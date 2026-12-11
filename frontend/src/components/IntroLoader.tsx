'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';

export default function IntroLoader() {
  const [visible, setVisible] = useState(true);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = setTimeout(() => setExiting(true), 1050);
    const doneTimer = setTimeout(() => setVisible(false), 1700);
    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] bg-[#020307] pointer-events-none select-none overflow-hidden flex items-center justify-center px-4 transition-opacity duration-600 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Center Promo Lockup: Logo -> Slides Left -> Club Name Wipes In -> Glides to Hero Title */}
      <div
        className={`relative flex items-center justify-center max-w-full transition-all duration-650 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          exiting
            ? '-translate-y-[calc(50dvh-56px)] sm:-translate-y-[calc(50dvh-64px)] scale-100 sm:scale-110 opacity-0'
            : 'translate-y-0 scale-100 opacity-100'
        }`}
      >
        <div className="animate-intro-logo shrink-0">
          <Image
            src="/robolution-icon-bright.png"
            alt="Robolution"
            width={56}
            height={56}
            priority
            className="w-10 h-10 sm:w-14 sm:h-14 object-contain drop-shadow-[0_0_18px_rgba(56,189,248,0.65)]"
          />
        </div>

        <div className="animate-intro-text overflow-hidden opacity-0">
          <div className="font-modern font-black text-xl sm:text-4xl tracking-tight text-white uppercase whitespace-nowrap">
            ROBOLUTION
          </div>
          <div className="font-mono text-[8px] sm:text-[10px] tracking-[0.2em] sm:tracking-[0.28em] text-cyan-400 uppercase whitespace-nowrap">
            TEAM PRATYUMNIS &bull; BIT MESRA
          </div>
        </div>
      </div>

      <style jsx>{`
        @keyframes introLogo {
          0% {
            opacity: 0;
            transform: scale(0.65);
          }
          35%,
          100% {
            opacity: 1;
            transform: scale(1);
          }
        }
        @keyframes introText {
          0%,
          40% {
            opacity: 0;
            max-width: 0;
            padding-left: 0;
            transform: translateX(-10px);
          }
          100% {
            opacity: 1;
            max-width: 280px;
            padding-left: 14px;
            transform: translateX(0);
          }
        }
        .animate-intro-logo {
          animation: introLogo 0.95s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .animate-intro-text {
          animation: introText 0.95s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
      `}</style>
    </div>
  );
}
