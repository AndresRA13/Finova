import React, { useState } from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import MobileQuickActionModal from './MobileQuickActionModal';
import MobileMenuModal from './MobileMenuModal';
import PinLockScreen from '../common/PinLockScreen';
import GlobalModalsHost from '../modals/GlobalModalsHost';

export default function AppLayout() {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [quickActionOpen, setQuickActionOpen] = useState(false);
  const [quickMenuOpen, setQuickMenuOpen] = useState(false);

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
        className="flex-1 flex flex-col min-w-0 lg:overflow-y-auto scroll-smooth pb-24 md:pb-10 outline-none"
      >
        <Topbar
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          isMobileMenuOpen={mobileSidebarOpen}
        />
        <div className="p-3.5 sm:p-6 lg:px-8 lg:py-6 flex-1">
          <Outlet />
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Navegación rápida móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 border-t px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around backdrop-blur-md no-print"
        style={{
          backgroundColor: 'var(--bg-topbar)',
          borderColor: 'var(--border-glass)',
        }}
      >
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl min-w-[56px] text-[10px] font-bold transition-colors ${
              isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`
          }
          style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
        >
          <i className="fa-solid fa-house text-base" aria-hidden="true" />
          <span>Inicio</span>
        </NavLink>

        <NavLink
          to="/expenses"
          className={({ isActive }) =>
            `flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl min-w-[56px] text-[10px] font-bold transition-colors ${
              isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`
          }
          style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
        >
          <i className="fa-solid fa-money-bill-trend-up text-base" aria-hidden="true" />
          <span>Gastos</span>
        </NavLink>

        {/* Center Floating Action Button */}
        <div className="relative -top-3.5 flex items-center justify-center">
          <button
            type="button"
            onClick={() => setQuickActionOpen(true)}
            aria-label="Añadir registro rápido"
            title="Acción rápida"
            className="w-13 h-13 rounded-full text-white flex items-center justify-center shadow-[0_8px_22px_rgba(5,150,105,0.42)] active:scale-95 transition-transform cursor-pointer border-4"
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
            `flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl min-w-[56px] text-[10px] font-bold transition-colors ${
              isActive ? 'text-emerald-600 dark:text-emerald-400' : ''
            }`
          }
          style={({ isActive }) => (!isActive ? { color: 'var(--text-muted)' } : undefined)}
        >
          <i className="fa-solid fa-arrow-trend-up text-base" aria-hidden="true" />
          <span>Ingresos</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setQuickMenuOpen(true)}
          className="flex flex-col items-center justify-center gap-0.5 py-1 px-3 rounded-xl min-w-[56px] text-[10px] font-bold cursor-pointer"
          style={{ color: 'var(--text-muted)' }}
          aria-label="Abrir menú de navegación"
        >
          <i className="fa-solid fa-table-cells-large text-base" aria-hidden="true" />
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

