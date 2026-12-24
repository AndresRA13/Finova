import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileQuickActionModal from './MobileQuickActionModal';
import MobileMenuModal from './MobileMenuModal';
import PinLockScreen from '../common/PinLockScreen';
import GlobalModalsHost from '../modals/GlobalModalsHost';
import { usePWA } from '../../context/PWAContext';

export default function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const { isOnline, updateAvailable, applyUpdate, dismissUpdate } = usePWA();

  return (
    <div
      className="flex min-h-dvh lg:h-dvh lg:overflow-hidden relative"
      style={{ backgroundColor: 'var(--bg-dark)' }}
    >
      <a href="#main-content" className="skip-link">
        Saltar al contenido principal
      </a>

      <Sidebar isOpen={mobileSidebarOpen} onClose={() => setMobileSidebarOpen(false)} />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 flex flex-col min-w-0 overflow-x-clip lg:overflow-y-auto scroll-smooth pb-24 md:pb-10 outline-none"
      >
        <Topbar
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          isMobileMenuOpen={mobileSidebarOpen}
        />

        {(!isOnline || updateAvailable) && (
          <div className="px-3.5 sm:px-6 lg:px-8 pt-3 space-y-2 no-print">
            {!isOnline && (
              <div
                role="status"
                className="flex items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border text-xs font-semibold bg-amber-500/12 border-amber-500/35 text-amber-700 dark:text-amber-300"
              >
                <span className="flex items-center gap-2">
                  <i className="fa-solid fa-triangle-exclamation" aria-hidden="true" />
                  Sin conexión a internet · Navegando con datos en caché local
                </span>
              </div>
            )}

            {updateAvailable && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl border text-xs font-semibold bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300"
              >
                <span className="flex items-center gap-2">
                  <i className="fa-solid fa-cloud-arrow-down" aria-hidden="true" />
                  Hay una nueva versión de Finova lista para aplicar.
                </span>
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={applyUpdate}
                    className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer transition"
                  >
                    Actualizar ahora
                  </button>
                  <button
                    type="button"
                    onClick={dismissUpdate}
                    aria-label="Ocultar aviso de actualización"
                    className="w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                  >
                    &times;
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        <div className="p-3.5 sm:p-6 lg:px-8 lg:py-6 flex-1">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Navegación rápida móvil"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t px-1.5 pt-2 pb-[max(0.55rem,env(safe-area-inset-bottom))] grid grid-cols-5 items-center backdrop-blur-md no-print"
        style={{
          backgroundColor: 'var(--bg-topbar)',
          borderColor: 'var(--border-glass)',
          transform: 'translateZ(0)',
        }}
      >
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-bold leading-none transition-colors ${
              isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`
          }
          style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
        >
          <i className="fa-solid fa-house text-base mb-0.5" aria-hidden="true" />
          <span>Inicio</span>
        </NavLink>

        <NavLink
          to="/expenses"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-bold leading-none transition-colors ${
              isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`
          }
          style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
        >
          <i className="fa-solid fa-money-bill-trend-up text-base mb-0.5" aria-hidden="true" />
          <span>Gastos</span>
        </NavLink>

        {/* Center Floating Action Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setQuickActionOpen(true)}
            aria-label="Añadir registro rápido"
            title="Acción rápida"
            className="-mt-7 w-13 h-13 rounded-full text-white flex items-center justify-center shadow-[0_8px_22px_rgba(5,150,105,0.42)] active:scale-95 transition-transform cursor-pointer border-4 shrink-0"
            style={{
              background: 'linear-gradient(135deg, #10b981, #059669)',
              borderColor: 'var(--bg-topbar)',
            }}
          >
            <i className="fa-solid fa-plus text-xl" aria-hidden="true" />
          </button>
        </div>

        <NavLink
          to="/income"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-bold leading-none transition-colors ${
              isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`
          }
          style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
        >
          <i className="fa-solid fa-arrow-trend-up text-base mb-0.5" aria-hidden="true" />
          <span>Ingresos</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setQuickMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 rounded-xl text-[10px] font-bold leading-none cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Abrir menú de navegación"
        >
          <i className="fa-solid fa-table-cells-large text-base mb-0.5" aria-hidden="true" />
          <span>Menú</span>
        </button>
      </nav>

      <MobileQuickActionModal
        open={quickActionOpen}
        onClose={() => setQuickActionOpen(false)}
      />
      <MobileMenuModal
        open={quickMenuOpen}
        onClose={() => setQuickMenuOpen(false)}
      />
      <GlobalModalsHost />
      <PinLockScreen />
    </div>
  );
}

