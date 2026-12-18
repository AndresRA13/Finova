import React from 'react';

export default function FilterSelect({
  value,
  onChange,
  options = [],
  ariaLabel = 'Filtrar',
  icon = 'fa-filter',
  className = '',
  id,
}) {
  return (
    <div className={`relative shrink-0 ${className}`}>
      {icon && (
        <i
          aria-hidden="true"
          className={`fa-solid ${icon} text-xs absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10`}
          style={{ color: 'var(--brand-adaptive)' }}
        />
      )}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel}
        className={`fn-select appearance-none text-sm font-semibold bg-[var(--bg-panel)]! pr-9! ${
          icon ? 'pl-9!' : 'pl-3.5!'
        }`}
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
      <i
        aria-hidden="true"
        className="fa-solid fa-chevron-down text-[11px] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
        style={{ color: 'var(--text-muted)' }}
      />
    </div>
  );
}

