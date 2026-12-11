/// <reference lib="webworker" />

interface InitPayload {
  type: 'init';
  canvas: OffscreenCanvas;
  width: number;
  height: number;
  dpr: number;
  vertex: string;
  fragment: string;
  uniforms: {
    uSpeed: number;
    uScale: number;
    uDetail: number;
    uGlow: number;
    uCoreSize: number;
    uSwirl: number;
    uFold: number;
    uBlackPoint: number;
    uBrightness: number;
    uColorMode: number;
    uGrain: number;
    uGrainIntensity: number;
    uOpacity: number;
    uMouseStrength: number;
    uEnableMouse: boolean;
    uColor1: number[];
    uColor2: number[];
    uColor3: number[];
    uBackgroundColor: number[];
    uLightMode: boolean;
  };
}

type WorkerMessage =
  | InitPayload
  | { type: 'resize'; width: number; height: number; dpr: number }
  | { type: 'mouse'; x: number; y: number }
  | { type: 'visibility'; hidden: boolean }
  | { type: 'dispose' };

let gl: WebGL2RenderingContext | null = null;
let program: WebGLProgram | null = null;
let rafId = 0;
let isHidden = false;
let isDisposed = false;
let targetMouse = [0.5, 0.5];
let currentMouse = [0.5, 0.5];
let frameCount = 0;

const loc: Record<string, WebGLUniformLocation | null> = {};

function compileShader(context: WebGL2RenderingContext, type: number, source: string) {
  const shader = context.createShader(type);
  if (!shader) return null;
  context.shaderSource(shader, source);
  context.compileShader(shader);
  if (!context.getShaderParameter(shader, context.COMPILE_STATUS)) {
    console.error('[molten.worker] Shader compile error:', context.getShaderInfoLog(shader));
    context.deleteShader(shader);
    return null;
  }
  return shader;
}

self.onmessage = (e: MessageEvent<WorkerMessage>) => {
  const msg = e.data;

  if (msg.type === 'init') {
    const { canvas, width, height, dpr, vertex, fragment, uniforms } = msg;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));

    gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, vertex);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragment);
    if (!vs || !fs) return;

    program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.error('[molten.worker] Program link error:', gl.getProgramInfoLog(program));
      return;
    }

    gl.useProgram(program);

    // Full-screen triangle
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const uniformNames = [
      'iResolution', 'iTime', 'uSpeed', 'uScale', 'uDetail', 'uGlow',
      'uCoreSize', 'uSwirl', 'uFold', 'uBlackPoint', 'uBrightness',
      'uColorMode', 'uGrain', 'uGrainIntensity', 'uOpacity', 'uMouse',
      'uMouseStrength', 'uEnableMouse', 'uColor1', 'uColor2', 'uColor3',
      'uBackgroundColor', 'uLightMode',
    ];
    for (const name of uniformNames) {
      loc[name] = gl.getUniformLocation(program, name);
    }

    gl.uniform2f(loc.iResolution, canvas.width, canvas.height);
    gl.uniform1f(loc.uSpeed, uniforms.uSpeed);
    gl.uniform1f(loc.uScale, uniforms.uScale);
    gl.uniform1f(loc.uDetail, uniforms.uDetail);
    gl.uniform1f(loc.uGlow, uniforms.uGlow);
    gl.uniform1f(loc.uCoreSize, uniforms.uCoreSize);
    gl.uniform1f(loc.uSwirl, uniforms.uSwirl);
    gl.uniform1f(loc.uFold, uniforms.uFold);
    gl.uniform1f(loc.uBlackPoint, uniforms.uBlackPoint);
    gl.uniform1f(loc.uBrightness, uniforms.uBrightness);
    gl.uniform1f(loc.uColorMode, uniforms.uColorMode);
    gl.uniform1f(loc.uGrain, uniforms.uGrain);
    gl.uniform1f(loc.uGrainIntensity, uniforms.uGrainIntensity);
    gl.uniform1f(loc.uOpacity, uniforms.uOpacity);
    gl.uniform1f(loc.uMouseStrength, uniforms.uMouseStrength);
    gl.uniform1i(loc.uEnableMouse, uniforms.uEnableMouse ? 1 : 0);
    gl.uniform3fv(loc.uColor1, uniforms.uColor1);
    gl.uniform3fv(loc.uColor2, uniforms.uColor2);
    gl.uniform3fv(loc.uColor3, uniforms.uColor3);
    gl.uniform3fv(loc.uBackgroundColor, uniforms.uBackgroundColor);
    gl.uniform1i(loc.uLightMode, uniforms.uLightMode ? 1 : 0);

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(0, 0, 0, 0);

    const t0 = performance.now();
    const loop = (t: number) => {
      if (isDisposed || !gl || !program) return;
      rafId = requestAnimationFrame(loop);

      if (isHidden) return;
      // Throttle to ~30fps to cut GPU fill-rate in half while keeping smooth drift
      frameCount++;
      if (frameCount % 2 !== 0) return;

      currentMouse[0] += 0.08 * (targetMouse[0] - currentMouse[0]);
      currentMouse[1] += 0.08 * (targetMouse[1] - currentMouse[1]);

      gl.uniform1f(loc.iTime, (t - t0) * 0.001);
      gl.uniform2f(loc.uMouse, currentMouse[0], currentMouse[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    rafId = requestAnimationFrame(loop);
    return;
  }

  if (msg.type === 'resize' && gl) {
    const w = Math.max(1, Math.floor(msg.width * msg.dpr));
    const h = Math.max(1, Math.floor(msg.height * msg.dpr));
    gl.canvas.width = w;
    gl.canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(loc.iResolution, w, h);
    return;
  }

  if (msg.type === 'mouse') {
    targetMouse = [msg.x, msg.y];
    return;
  }

  if (msg.type === 'visibility') {
    isHidden = msg.hidden;
    return;
  }

  if (msg.type === 'dispose') {
    isDisposed = true;
    if (rafId) cancelAnimationFrame(rafId);
    gl = null;
    program = null;
  }
};
