import React from 'react';

export function FinovaLogo({ size = 44, className = '', rounded = 'rounded-2xl' }) {
  return (
    <div
      className={`inline-flex items-center justify-center bg-black border border-emerald-500/25 overflow-hidden shrink-0 shadow-sm ${rounded} ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src="/assets/images/Finova.png"
        alt="Finova Logo"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

