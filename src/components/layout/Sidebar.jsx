import React, { useEffect, useMemo, useState, useRef } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useFinova } from '../../context/FinovaContext';
import { FinovaLogo } from '../common/FinovaLogo';
import UserAvatar from '../common/UserAvatar';
import ProfileDropdown from './ProfileDropdown';
import { computeLoanMetrics } from '../../utils/finance';

const NAV_GROUPS = [
  {
    label: 'Finanzas & Flujo',
    items: [
      { to: '/dashboard', label: 'Panel', icon: 'fa-table-cells-large' },
      { to: '/expenses', label: 'Gastos', icon: 'fa-money-bill-trend-up' },
      { to: '/income', label: 'Ingresos', icon: 'fa-arrow-trend-up' },
      { to: '/accounts', label: 'Fondos', icon: 'fa-building-columns' },
    ],
  },
  {
    label: 'Planificación & Crédito',
    items: [
      { to: '/budget', label: 'Presupuesto', icon: 'fa-wallet' },
      { to: '/savings', label: 'Ahorros', icon: 'fa-piggy-bank' },
      { to: '/debts', label: 'Deudas', icon: 'fa-hand-holding-dollar' },
      { to: '/loans', label: 'Préstamos', icon: 'fa-file-invoice-dollar' },
    ],
  },
  {
    label: 'Análisis & Cuenta',
    items: [
      { to: '/reports', label: 'Reportes', icon: 'fa-chart-pie' },
      { to: '/profile', label: 'Perfil', icon: 'fa-circle-user' },
      { to: '/settings', label: 'Configuración', icon: 'fa-gear' },
    ],
  },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, avatarIcon, effectivePhotoURL } = useAuth();
  const { loans, debts } = useFinova();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const userEmail = user?.email || 'Inicie sesión';
  const displayName = user?.displayName || (userEmail.includes('@') ? userEmail.split('@')[0] : 'Usuario');

  const pendingLoansCount = useMemo(() => {
    return loans.filter((l) => {
      const m = computeLoanMetrics(l);
      return !m.isCompleted && m.interestRemaining > 0;
    }).length;
  }, [loans]);

  const activeDebtsCount = useMemo(() => {
    return debts.filter((d) => {
      const rem = Math.max(0, (parseFloat(d.amount) || 0) - (parseFloat(d.paidAmount) || 0));
      return d.status !== 'completed' && rem > 0;
    }).length;
  }, [debts]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    return () => document.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 bg-black/60 z-[999] lg:hidden backdrop-blur-xs"
        />
      )}

      <aside
        aria-label="Barra lateral de navegación"
        className={`fixed lg:static top-0 bottom-0 left-0 z-[1000] w-[268px] lg:w-[264px] bg-black border-r border-[#161618] flex flex-col pt-5 pb-4 text-white shrink-0 transition-transform duration-300 ease-out ${
          isOpen
            ? 'translate-x-0 shadow-[20px_0_50px_rgba(0,0,0,0.5)]'
            : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className="px-6 mb-5 flex flex-col items-center text-center gap-2 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú lateral"
            className="lg:hidden absolute right-4 top-0 w-10 h-10 rounded-full bg-white/10 text-gray-200 flex items-center justify-center cursor-pointer hover:bg-white/20"
          >
            <i className="fa-solid fa-xmark text-base" />
          </button>

          <FinovaLogo size={50} rounded="rounded-2xl" />
          <div className="min-w-0 max-w-full">
            <h1 className="text-[20px] font-extrabold tracking-tight text-white! m-0 truncate">
              Finova
            </h1>
            <p className="text-[10px] font-semibold uppercase tracking-[1.2px] text-emerald-400/90 m-0 mt-0.5 truncate">
              Finanzas Inteligentes
            </p>
          </div>
        </div>

        {/* Navigation Links */}
        <nav aria-label="Menú principal" className="px-4 mb-3 flex-1 overflow-y-auto space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="text-[10px] uppercase tracking-[1.2px] text-zinc-400 mb-2 pl-3.5 font-bold">
                {group.label}
              </p>

              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={onClose}
                    className={({ isActive }) =>
                      `relative flex items-center gap-3.5 px-4 py-2.5 min-h-[40px] rounded-xl text-sm transition-all ${
                        isActive
                          ? 'bg-white/14 text-white font-bold border border-white/12'
                          : 'text-zinc-300 font-medium hover:bg-white/8 hover:text-white border border-transparent'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-[22%] bottom-[22%] w-[3px] rounded-r bg-emerald-400"
                          />
                        )}
                        <i
                          aria-hidden="true"
                          className={`fa-solid ${item.icon} text-[15px] w-5 text-center ${
                            isActive ? 'text-emerald-400' : 'text-zinc-400'
                          }`}
                        />
                        <span className="flex-1 truncate">{item.label}</span>
                        {item.to === '/loans' && pendingLoansCount > 0 && (
                          <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-amber-500 text-black">
                            {pendingLoansCount}
                          </span>
                        )}
                        {item.to === '/debts' && activeDebtsCount > 0 && (
                          <span className="px-2 py-0.5 text-[10px] font-extrabold rounded-full bg-emerald-600 text-white">
                            {activeDebtsCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        {/* User Profile Card */}
        <div className="mt-auto px-4 pt-3 border-t border-white/10">
          <div className="relative" ref={profileRef}>
            <ProfileDropdown
              open={profileOpen}
              onClose={() => setProfileOpen(false)}
              anchorRef={profileRef}
              placement="top-full"
            />

            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              aria-label="Abrir perfil y opciones de sesión"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left cursor-pointer transition-all group ${
                profileOpen
                  ? 'bg-white/14 border-white/25'
                  : 'bg-white/6 hover:bg-white/12 border-white/10 hover:border-white/20'
              }`}
            >
              <div className="relative shrink-0">
                <UserAvatar
                  name={displayName}
                  photoURL={effectivePhotoURL}
                  avatarIcon={avatarIcon}
                  sizeClass="w-10 h-10"
                  textClass="text-xs"
                />
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-400 border-2 border-black"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-bold text-white truncate m-0 leading-tight">
                  {displayName}
                </p>
                <p className="text-[11px] text-zinc-400 truncate m-0 mt-0.5">{userEmail}</p>
              </div>
              <i
                className={`fa-solid fa-chevron-up text-[11px] text-zinc-400 group-hover:text-white transition-transform pr-1 ${
                  profileOpen ? 'rotate-180 text-white' : ''
                }`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

