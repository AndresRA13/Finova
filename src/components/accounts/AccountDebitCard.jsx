import React from 'react';
import { getAccountTypeMeta } from '../../utils/finance';

const CARD_PALETTES = {
  '#059669': {
    gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 52%, #10b981 100%)',
    glow: 'rgba(16, 185, 129, 0.35)',
    badge: 'EMERALD',
  },
  '#0d9488': {
    gradient: 'linear-gradient(135deg, #134e4a 0%, #0d9488 55%, #2dd4bf 100%)',
    glow: 'rgba(45, 212, 191, 0.3)',
    badge: 'TEAL',
  },
  '#3b82f6': {
    gradient: 'linear-gradient(135deg, #0f172a 0%, #1d4ed8 55%, #3b82f6 100%)',
    glow: 'rgba(59, 130, 246, 0.34)',
    badge: 'CLASSIC',
  },
  '#ec4899': {
    gradient: 'linear-gradient(135deg, #4a044e 0%, #be185d 52%, #ec4899 100%)',
    glow: 'rgba(236, 72, 153, 0.34)',
    badge: 'DIGITAL',
  },
  '#8b5cf6': {
    gradient: 'linear-gradient(135deg, #1e1b4b 0%, #6d28d9 52%, #8b5cf6 100%)',
    glow: 'rgba(139, 92, 246, 0.36)',
    badge: 'INFINITE',
  },
  '#f59e0b': {
    gradient: 'linear-gradient(135deg, #451a03 0%, #b45309 50%, #f59e0b 100%)',
    glow: 'rgba(245, 158, 11, 0.34)',
    badge: 'GOLD',
  },
  '#64748b': {
    gradient: 'linear-gradient(135deg, #09090b 0%, #334155 55%, #64748b 100%)',
    glow: 'rgba(100, 116, 139, 0.3)',
    badge: 'PLATINUM',
  },
};

function getLastFour(id = '', name = '') {
  const seed = `${id}${name}` || 'finova';
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  }
  return String(1000 + (hash % 9000)).slice(-4);
}

function getCardKindConfig(type) {
  switch (type) {
    case 'digital':
      return {
        label: 'Billetera Digital',
        network: 'VIRTUAL PAY',
        icon: 'fa-mobile-screen-button',
        showChip: false,
        showNfc: true,
        digitsLabel: 'APP WALLET',
      };
    case 'bank':
      return {
        label: 'Cuenta Bancaria',
        network: 'DÉBITO',
        icon: 'fa-building-columns',
        showChip: true,
        showNfc: true,
        digitsLabel: 'CUENTA',
      };
    case 'cash':
      return {
        label: 'Efectivo',
        network: 'CASH VAULT',
        icon: 'fa-money-bill-wave',
        showChip: false,
        showNfc: false,
        digitsLabel: 'BOLSILLO',
      };
    case 'card':
      return {
        label: 'Tarjeta',
        network: 'FINOVA CARD',
        icon: 'fa-credit-card',
        showChip: true,
        showNfc: true,
        digitsLabel: 'TARJETA',
      };
    default:
      return {
        label: 'Fondo / Inversión',
        network: 'RESERVA',
        icon: 'fa-vault',
        showChip: true,
        showNfc: false,
        digitsLabel: 'FONDO',
      };
  }
}

export default function AccountDebitCard({
  account,
  balance = 0,
  formatCurrency,
  compact = false,
  onClick,
  onEdit,
  onDelete,
  isPreview = false,
}) {
  const color = account?.color || '#059669';
  const palette = CARD_PALETTES[color] || {
    gradient: `linear-gradient(135deg, #090d0c 0%, ${color} 100%)`,
    glow: 'rgba(16, 185, 129, 0.28)',
    badge: 'FINOVA',
  };
  const typeMeta = getAccountTypeMeta(account?.type);
  const kind = getCardKindConfig(account?.type);
  const last4 = getLastFour(account?.id, account?.name);
  const isNegative = balance < 0;

  if (compact) {
    return (
      <button
        type="button"
        onClick={onClick}
        className="group relative w-full rounded-[20px] p-4 text-left text-white overflow-hidden transition-all duration-200 hover:-translate-y-1 cursor-pointer border border-white/15"
        style={{
          background: palette.gradient,
          boxShadow: `0 10px 24px -8px ${palette.glow}`,
        }}
      >
        {/* Decorative glossy highlights */}
        <div
          aria-hidden="true"
          className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/15 blur-xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute right-3 bottom-2 text-white/8 text-5xl pointer-events-none"
        >
          <i className={`fa-solid ${kind.icon}`} />
        </div>

        <div className="relative z-10 flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            {kind.showChip ? (
              <span
                aria-hidden="true"
                className="w-7 h-5 rounded-[5px] bg-gradient-to-br from-amber-200 via-yellow-300 to-amber-500 border border-amber-100/60 shrink-0 shadow-xs flex items-center justify-center"
              >
                <span className="w-3.5 h-2.5 border border-amber-900/35 rounded-[2px]" />
              </span>
            ) : (
              <span className="w-7 h-7 rounded-lg bg-white/18 backdrop-blur-xs flex items-center justify-center text-xs shrink-0">
                <i className={`fa-solid ${typeMeta.icon}`} aria-hidden="true" />
              </span>
            )}
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/80 truncate">
              {kind.label}
            </span>
          </div>
          {kind.showNfc && (
            <i
              className="fa-solid fa-wifi rotate-90 text-xs text-white/75 shrink-0"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="relative z-10">
          <p className="text-xs font-bold text-white/85 truncate m-0">
            {account?.name || 'Mi Fondo'}
          </p>
          <p
            className={`text-lg sm:text-xl font-extrabold m-0 mt-0.5 truncate fn-money ${
              isNegative ? 'text-rose-200' : 'text-white'
            }`}
          >
            {formatCurrency(balance)}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between mt-3 pt-2 border-t border-white/15 text-[10px] font-mono text-white/80">
          <span>•••• {last4}</span>
          <span className="font-sans font-extrabold tracking-widest uppercase text-white/90">
            {kind.network}
          </span>
        </div>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {/* Realistic Debit / Wallet Card */}
      <div
        className="relative w-full rounded-[24px] p-5 sm:p-6 text-white overflow-hidden border border-white/18 flex flex-col justify-between min-h-[205px] sm:min-h-[218px] transition-transform duration-200 hover:-translate-y-0.5"
        style={{
          background: palette.gradient,
          boxShadow: `0 16px 34px -10px ${palette.glow}`,
        }}
      >
        {/* Ambient card sheen & watermarks */}
        <div
          aria-hidden="true"
          className="absolute -top-14 -right-14 w-44 h-44 rounded-full bg-white/15 blur-2xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-16 -left-10 w-40 h-40 rounded-full bg-black/25 blur-2xl pointer-events-none"
        />
        <div
          aria-hidden="true"
          className="absolute right-5 bottom-11 text-white/[0.07] text-7xl pointer-events-none"
        >
          <i className={`fa-solid ${kind.icon}`} />
        </div>

        {/* Card Top Row: Brand & Type Badge */}
        <div className="relative z-10 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/16 backdrop-blur-xs text-[10px] font-bold uppercase tracking-wider text-white border border-white/15">
              <i className={`fa-solid ${typeMeta.icon}`} aria-hidden="true" />
              {kind.label}
            </span>
            <h4 className="text-lg sm:text-xl font-extrabold text-white! m-0 mt-2 truncate tracking-tight">
              {account?.name || 'Nombre del Fondo'}
            </h4>
          </div>

          <div className="flex flex-col items-end shrink-0 gap-1">
            <span className="text-[11px] font-extrabold tracking-[0.18em] uppercase text-white/95">
              Finova
            </span>
            {kind.showNfc ? (
              <i
                className="fa-solid fa-wifi rotate-90 text-sm text-white/75"
                aria-hidden="true"
              />
            ) : (
              <span className="text-[9px] font-bold uppercase tracking-widest text-white/70">
                {palette.badge}
              </span>
            )}
          </div>
        </div>

        {/* Card Middle Row: EMV Chip + Available Balance */}
        <div className="relative z-10 flex items-end justify-between gap-3 my-3">
          <div className="min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-widest text-white/75 block mb-0.5">
              Saldo Disponible
            </span>
            <p
              className={`text-2xl sm:text-[26px] font-extrabold m-0 leading-tight truncate fn-money ${
                isNegative ? 'text-rose-200' : 'text-white'
              }`}
            >
              {formatCurrency(balance)}
            </p>
          </div>

          {kind.showChip ? (
            <div
              aria-hidden="true"
              className="w-11 h-8 rounded-[7px] bg-gradient-to-br from-amber-100 via-yellow-300 to-amber-500 border border-white/40 shadow-inner shrink-0 relative overflow-hidden"
            >
              <div className="absolute inset-x-1.5 top-2.5 bottom-2.5 border-y border-amber-900/35" />
              <div className="absolute inset-y-1.5 left-3.5 right-3.5 border-x border-amber-900/35" />
            </div>
          ) : (
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center text-white text-base shrink-0"
            >
              <i className={`fa-solid ${kind.icon}`} />
            </div>
          )}
        </div>

        {/* Card Bottom Row: Masked Number + Initial Balance / Network */}
        <div className="relative z-10 pt-2.5 border-t border-white/18 flex items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-mono text-white/90 tracking-wider">
            <span className="hidden sm:inline opacity-65">•••• •••• ••••</span>
            <span className="sm:hidden opacity-65">••••</span>
            <span className="font-bold">{last4}</span>
          </div>

          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] text-white/80 truncate fn-money">
              Base: {formatCurrency(account?.balance || 0)}
            </span>
            <span className="px-2 py-0.5 rounded-md bg-black/25 text-[9px] font-extrabold tracking-widest uppercase text-white shrink-0">
              {kind.network}
            </span>
          </div>
        </div>
      </div>

      {/* Card Footer Actions (outside card surface to keep debit card clean & realistic) */}
      {!isPreview && (onEdit || onDelete) && (
        <div className="flex items-center gap-2 px-1">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="fn-btn-secondary flex-1 py-2 text-xs"
            >
              <i className="fa-solid fa-pen" aria-hidden="true" /> Editar Fondo
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
              title="Eliminar fondo"
            >
              <i className="fa-solid fa-trash" aria-hidden="true" /> Eliminar
            </button>
          )}
        </div>
      )}
    </div>
  );
}

