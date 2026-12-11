'use client';

import React, { useRef, useState, useCallback } from 'react';
import './holo-card.css';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  className?: string;
  outerClassName?: string;
  spotlightColor?: string;
  badge?: string;
  reticle?: boolean;
  chamfer?: boolean;
  glowOnHover?: boolean;
  transparent?: boolean;
  tilt?: boolean;
}

const TILT_DIV = 3.5; // Lower = steeper tilt, Higher = subtler tilt

export default function GlassCard({
  children,
  className = '',
  outerClassName = '',
  spotlightColor = 'rgba(255, 255, 255, 0.08)',
  badge,
  reticle = true,
  chamfer = false,
  glowOnHover = true,
  transparent = false,
  tilt = true,
  ...props
}: GlassCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const rafRef = useRef<number>(0);

  const handlePointerEnter = useCallback(() => {
    const el = containerRef.current;
    if (el) {
      const rect = el.getBoundingClientRect();
      rectRef.current = { left: rect.left, top: rect.top, width: rect.width || 1, height: rect.height || 1 };
    }
    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = '1';
    }
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (!rectRef.current) return;
    const { clientX, clientY } = e;

    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        const rect = rectRef.current;
        const el = containerRef.current;
        if (!rect || !el) return;

        const x = clientX - rect.left;
        const y = clientY - rect.top;

        if (spotlightRef.current) {
          spotlightRef.current.style.background = `radial-gradient(400px circle at ${x}px ${y}px, ${spotlightColor}, transparent 70%)`;
        }

        if (tilt && e.pointerType === 'mouse') {
          const px = (x / rect.width) * 100;
          const py = (y / rect.height) * 100;

          el.style.setProperty('--card-hx', `${px.toFixed(1)}%`);
          el.style.setProperty('--card-hy', `${py.toFixed(1)}%`);
          el.style.setProperty('--card-rx', `${((py - 50) / TILT_DIV).toFixed(2)}deg`);
          el.style.setProperty('--card-ry', `${(-(px - 50) / TILT_DIV).toFixed(2)}deg`);
        }
      });
    }
  }, [tilt, spotlightColor]);

  const handlePointerLeave = useCallback(() => {
    rectRef.current = null;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = '0';
    }
    const el = containerRef.current;
    if (!el) return;
    for (const prop of ['--card-hx', '--card-hy', '--card-rx', '--card-ry']) {
      el.style.removeProperty(prop);
    }
  }, []);

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={`${tilt ? 'holo-card' : ''} relative group rounded-[1.75rem] p-1.5 transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        glowOnHover
          ? 'hover:shadow-[0_0_30px_rgba(255,255,255,0.06)]'
          : ''
      } ${outerClassName}`}
      style={{
        background: transparent
          ? 'transparent'
          : 'linear-gradient(135deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.02) 60%, rgba(255, 255, 255, 0.08) 100%)',
      }}
      {...props}
    >
      {/* Holographic foil shimmer layer */}
      {tilt && <div className="holo-card__foil" aria-hidden="true" />}

      {/* Dynamic Cursor Spotlight Overlay */}
      <div
        ref={spotlightRef}
        className="pointer-events-none absolute inset-0 rounded-[1.75rem] opacity-0 transition-opacity duration-300 -z-0"
      />

      {/* Outer Hairline Border */}
      <div className="absolute inset-0 rounded-[1.75rem] border border-white/10 group-hover:border-white/25 pointer-events-none transition-colors duration-500" />

      {/* Inner Machined Core (Double-Bezel) */}
      <div
        className={`relative z-10 w-full h-full rounded-[calc(1.75rem-0.375rem)] ${
          transparent
            ? 'bg-transparent border border-white/10'
            : 'bg-[#03060c]/80 backdrop-blur-xl shadow-[inset_0_1px_1px_rgba(255,255,255,0.18)] group-hover:bg-[#03060c]/70'
        } p-5 sm:p-6 flex flex-col justify-between overflow-hidden transition-colors duration-500 ${className}`}
      >
        {/* Subtle Laser Scanline sweep on hover */}
        <div className="pointer-events-none absolute -inset-full opacity-0 group-hover:opacity-100 transition-opacity duration-700 bg-gradient-to-r from-transparent via-white/[0.04] to-transparent group-hover:translate-x-full duration-1000 transform -skew-x-12" />

        {/* Aerospace Reticles / Corner Brackets */}
        {reticle && (
          <>
            <span className="pointer-events-none absolute top-2.5 left-2.5 font-mono text-[9px] text-white/20 select-none tracking-tighter">
              +
            </span>
            <span className="pointer-events-none absolute top-2.5 right-2.5 font-mono text-[9px] text-white/20 select-none tracking-tighter">
              +
            </span>
            <span className="pointer-events-none absolute bottom-2.5 left-2.5 font-mono text-[9px] text-white/20 select-none tracking-tighter">
              +
            </span>
            <span className="pointer-events-none absolute bottom-2.5 right-2.5 font-mono text-[9px] text-white/20 select-none tracking-tighter">
              +
            </span>
          </>
        )}

        {/* Micro Telemetry Eyebrow Badge (if provided) */}
        {badge && (
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="font-mono text-[9px] sm:text-[10px] uppercase tracking-widest text-slate-300 group-hover:text-white transition-colors">
              {badge}
            </span>
          </div>
        )}

        {/* Card Content */}
        {children}
      </div>
    </div>
  );
}
