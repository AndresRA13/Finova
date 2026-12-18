import React from 'react';

export default function FinovaLoader({ text = 'Preparando tu centro financiero...' }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#050507] text-white overflow-hidden select-none"
    >
      <div
        aria-hidden="true"
        className="w-[340px] h-[340px] rounded-full absolute pointer-events-none fn-aura-breath"
        style={{
          background: 'radial-gradient(circle, rgba(16, 185, 129, 0.28) 0%, transparent 68%)',
          filter: 'blur(26px)',
        }}
      />

      <div className="relative z-10 mb-5 w-24 h-24 rounded-3xl bg-black border border-emerald-500/35 shadow-[0_14px_38px_rgba(5,150,105,0.28)] flex items-center justify-center overflow-hidden p-1">
        <img
          src="/assets/icons/icon-192x192.png"
          alt="Finova"
          className="w-full h-full object-contain"
        />
      </div>

      <div className="relative z-10 text-[14px] font-extrabold tracking-[0.3em] uppercase text-white mb-2.5">
        Finova
      </div>

      <div className="relative z-10 w-36 h-[3px] rounded-full bg-white/12 overflow-hidden mb-3">
        <div
          className="h-full w-1/2 rounded-full fn-shimmer-bar"
          style={{
            background: 'linear-gradient(90deg, transparent, #10b981, #ffffff, transparent)',
          }}
        />
      </div>

      <div className="relative z-10 text-xs text-zinc-400 font-medium tracking-wide">
        {text}
      </div>
    </div>
  );
}

