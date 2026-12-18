import React from 'react';

export default function FinovaLoader({
  text = 'Preparando tu centro financiero...',
  subtext = 'Finanzas Inteligentes',
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050709] text-white overflow-hidden select-none px-6"
    >
      {/* Subtle Fintech Perspective Dot Matrix */}
      <div
        aria-hidden="true"
        className="absolute inset-0 pointer-events-none opacity-45"
        style={{
          backgroundImage:
            'radial-gradient(rgba(16, 185, 129, 0.22) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          WebkitMaskImage:
            'radial-gradient(circle at center, black 15%, transparent 72%)',
          maskImage:
            'radial-gradient(circle at center, black 15%, transparent 72%)',
        }}
      />

      {/* Ambient Volumetric Emerald Aura */}
      <div
        aria-hidden="true"
        className="w-[380px] h-[380px] rounded-full absolute pointer-events-none fn-aura-breath"
        style={{
          background:
            'radial-gradient(circle, rgba(16, 185, 129, 0.26) 0%, rgba(5, 150, 105, 0.1) 42%, transparent 70%)',
          filter: 'blur(36px)',
        }}
      />

      {/* Orbital Emblem Centerpiece */}
      <div className="relative z-10 flex items-center justify-center w-[136px] h-[136px] mb-6">
        {/* Expanding Sonar Halo */}
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full border border-emerald-400/35 fn-pulse-ring"
        />

        {/* Primary Rotating Emerald Comet Arc */}
        <svg
          aria-hidden="true"
          viewBox="0 0 136 136"
          className="absolute inset-0 w-full h-full fn-orbit-spin"
        >
          <defs>
            <linearGradient id="fnLoaderOrbGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6ee7b7" stopOpacity="1" />
              <stop offset="55%" stopColor="#10b981" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0" />
            </linearGradient>
          </defs>
          <circle
            cx="68"
            cy="68"
            r="63"
            fill="none"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="1.5"
          />
          <circle
            cx="68"
            cy="68"
            r="63"
            fill="none"
            stroke="url(#fnLoaderOrbGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="135 270"
          />
        </svg>

        {/* Secondary Counter-Rotating Micro Track */}
        <svg
          aria-hidden="true"
          viewBox="0 0 136 136"
          className="absolute inset-0 w-full h-full fn-orbit-reverse opacity-65"
        >
          <circle
            cx="68"
            cy="68"
            r="55"
            fill="none"
            stroke="rgba(52, 211, 153, 0.28)"
            strokeWidth="1.2"
            strokeDasharray="6 10"
            strokeLinecap="round"
          />
        </svg>

        {/* Elevated Glass Squircle Badge */}
        <div
          className="relative z-10 w-[86px] h-[86px] rounded-[24px] flex items-center justify-center p-2 border border-emerald-400/35 overflow-hidden fn-float-slow"
          style={{
            background:
              'linear-gradient(155deg, rgba(16, 26, 22, 0.96) 0%, #030504 100%)',
            boxShadow:
              '0 18px 44px rgba(5, 150, 105, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
          }}
        >
          <img
            src="/assets/icons/icon-192x192.png"
            alt="Finova"
            className="w-full h-full object-contain rounded-xl"
          />
        </div>
      </div>

      {/* Wordmark & Tagline */}
      <div className="relative z-10 text-center mb-4">
        <div
          className="text-[20px] font-extrabold tracking-[0.38em] uppercase pl-[0.38em] leading-none"
          style={{
            background: 'linear-gradient(180deg, #ffffff 0%, #a7f3d0 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          Finova
        </div>
        <div className="mt-2 inline-flex items-center gap-2 text-[10px] font-bold tracking-[0.22em] uppercase text-emerald-400/90">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse" />
          <span>{subtext}</span>
        </div>
      </div>

      {/* Sleek Telemetry Comet Progress Track */}
      <div className="relative z-10 w-52 h-[3px] rounded-full bg-white/10 overflow-hidden mb-4">
        <div
          className="h-full w-1/2 rounded-full fn-shimmer-bar"
          style={{
            background:
              'linear-gradient(90deg, transparent, #059669, #34d399, #ecfdf5, transparent)',
            boxShadow: '0 0 12px rgba(16, 185, 129, 0.85)',
          }}
        />
      </div>

      {/* Live Equalizer Status Pill */}
      <div
        className="relative z-10 inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-white/10 bg-white/[0.04] backdrop-blur-md shadow-lg"
      >
        <span aria-hidden="true" className="inline-flex items-end gap-[3px] h-3">
          <span
            className="w-[2.5px] h-3 rounded-full bg-emerald-400 fn-eq-bar"
            style={{ animationDelay: '0ms' }}
          />
          <span
            className="w-[2.5px] h-3 rounded-full bg-emerald-300 fn-eq-bar"
            style={{ animationDelay: '150ms' }}
          />
          <span
            className="w-[2.5px] h-3 rounded-full bg-teal-400 fn-eq-bar"
            style={{ animationDelay: '300ms' }}
          />
          <span
            className="w-[2.5px] h-3 rounded-full bg-emerald-500 fn-eq-bar"
            style={{ animationDelay: '450ms' }}
          />
        </span>
        <span className="text-xs text-zinc-300 font-medium tracking-wide">
          {text}
        </span>
      </div>
    </div>
  );
}
