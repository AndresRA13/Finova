import React, { useState, useRef, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useTheme } from '../../context/ThemeContext';
import { useFinova } from '../../context/FinovaContext';
import { useAuth } from '../../context/AuthContext';
import UserAvatar from '../common/UserAvatar';
import ProfileDropdown from './ProfileDropdown';

const TITLE_MAP = {
  '/dashboard': 'Panel de Control',
  '/expenses': 'Gastos',
  '/income': 'Ingresos',
  '/accounts': 'Fondos y Cuentas',
  '/budget': 'Presupuesto',
  '/savings': 'Metas de Ahorro',
  '/debts': 'Deudas y Compromisos',
  '/loans': 'Préstamos Personales',
  '/reports': 'Estadísticas y Reportes',
  '/profile': 'Perfil de Usuario',
  '/settings': 'Configuración',
};

export default function Topbar({ onOpenMobileMenu, isMobileMenuOpen }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { isDark, toggleTheme, isPrivacy, togglePrivacy } = useTheme();
  const {
    financialAlerts,
    markAlertAsRead,
    markAllAlertsAsRead,
    lockEnabled,
    biometricEnabled,
    lockApp,
    openQuickModal,
    updateSettings,
  } = useFinova();
  const { user, avatarIcon, effectivePhotoURL } = useAuth();

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  const pageTitle = TITLE_MAP[pathname] || 'Finova';
  const displayName = user?.displayName || user?.email?.split('@')[0] || 'Usuario';
  const totalAlerts = financialAlerts.length;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setNotifOpen(false);
    };
    document.addEventListener('click', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('click', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleToggleTheme = () => {
    const next = !isDark;
    toggleTheme();
    updateSettings({ theme: next ? 'dark' : 'light' });
  };

  const handleTogglePrivacy = () => {
    const next = !isPrivacy;
    togglePrivacy();
    updateSettings({ privacyMode: next });
  };

  return (
    <header
      className="sticky top-0 z-50 border-b transition-colors no-print"
      style={{
        backgroundColor: 'var(--bg-topbar)',
        borderColor: 'var(--border-glass)',
      }}
    >
      <div className="flex justify-between items-center gap-2 sm:gap-3 px-3.5 sm:px-6 lg:px-8 py-3">
        {/* Left: Mobile Menu + Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Abrir menú de navegación"
            aria-expanded={isMobileMenuOpen}
            className="fn-icon-btn lg:hidden!"
          >
            <i className="fa-solid fa-bars-staggered" aria-hidden="true" />
          </button>
          <h2
            className="text-base sm:text-[22px] font-extrabold tracking-tight truncate m-0"
            style={{ color: 'var(--text-main)' }}
          >
            {pageTitle}
          </h2>
        </div>

        {/* Right: Quick Actions + Privacy + Theme + Lock + Bell + Avatar */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 ml-auto shrink-0">
          {/* Desktop / Tablet Quick Transaction Actions */}
          <div className="hidden md:flex items-center gap-2 mr-1">
            <button
              type="button"
              onClick={() => openQuickModal('income')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
              <span>Añadir Ingreso</span>
            </button>
            <button
              type="button"
              onClick={() => openQuickModal('expense')}
              className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-sm"
            >
              <i className="fa-solid fa-minus" aria-hidden="true" />
              <span>Añadir Gasto</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleTogglePrivacy}
            aria-label={isPrivacy ? 'Mostrar saldos' : 'Ocultar saldos (Modo Privacidad)'}
            title={isPrivacy ? 'Mostrar saldos' : 'Ocultar saldos (Modo Privacidad)'}
            className={`fn-icon-btn ${isPrivacy ? 'active' : ''}`}
          >
            <i className={`fa-solid ${isPrivacy ? 'fa-eye-slash' : 'fa-eye'}`} aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            title={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
            className="fn-icon-btn"
          >
            <i className={`fa-solid ${isDark ? 'fa-sun' : 'fa-moon'}`} aria-hidden="true" />
          </button>

          {lockEnabled && (
            <button
              type="button"
              onClick={lockApp}
              aria-label={biometricEnabled ? 'Bloquear aplicación con Huella' : 'Bloquear aplicación con PIN'}
              title={biometricEnabled ? 'Bloquear aplicación (Huella)' : 'Bloquear aplicación (PIN)'}
              className="fn-icon-btn"
            >
              <i className={`fa-solid ${biometricEnabled ? 'fa-fingerprint' : 'fa-lock'}`} aria-hidden="true" />
            </button>
          )}

          {/* Alerts Bell */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setProfileOpen(false);
                setNotifOpen((prev) => !prev);
              }}
              aria-label={`Alertas financieras (${totalAlerts})`}
              aria-expanded={notifOpen}
              aria-haspopup="true"
              aria-controls="notif-panel"
              title="Alertas de deudas, préstamos y presupuestos"
              className="fn-icon-btn"
            >
              <i className="fa-regular fa-bell" aria-hidden="true" />
              {totalAlerts > 0 && (
                <span
                  className="absolute -top-1 -right-1 text-white text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center border-2"
                  style={{ borderColor: 'var(--bg-topbar)', backgroundColor: 'var(--accent-brand)' }}
                >
                  {totalAlerts}
                </span>
              )}
            </button>

            {notifOpen && (
              <div
                id="notif-panel"
                role="region"
                aria-label="Alertas Financieras"
                className="fixed sm:absolute top-[70px] sm:top-[calc(100%+12px)] left-4 right-4 sm:left-auto sm:right-0 sm:w-[350px] max-h-[460px] rounded-[18px] border shadow-2xl flex flex-col overflow-hidden z-[2000] animate-fadeIn"
                style={{
                  backgroundColor: 'var(--bg-panel)',
                  borderColor: 'var(--border-glass)',
                }}
              >
                <div
                  className="px-4 py-3.5 border-b flex justify-between items-center gap-2"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-bold m-0" style={{ color: 'var(--text-main)' }}>
                      Centro de Alertas
                    </h3>
                    <span
                      className="text-[11px] font-bold uppercase"
                      style={{ color: 'var(--brand-adaptive)' }}
                    >
                      {totalAlerts === 0 ? 'Todo al día' : `${totalAlerts} Avisos`}
                    </span>
                  </div>
                  {totalAlerts > 0 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        markAllAlertsAsRead();
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 transition-colors hover:opacity-90 inline-flex items-center gap-1"
                      style={{
                        backgroundColor: 'var(--accent-brand-dim)',
                        borderColor: 'var(--accent-brand-ring)',
                        color: 'var(--brand-adaptive)',
                      }}
                    >
                      <i className="fa-solid fa-check-double text-[10px]" aria-hidden="true" />
                      Marcar todas
                    </button>
                  )}
                </div>

                <div className="overflow-y-auto p-2.5 max-h-[360px]">
                  {totalAlerts === 0 ? (
                    <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                      <i
                        className="fa-solid fa-circle-check text-3xl text-emerald-500 block mb-2.5"
                        aria-hidden="true"
                      />
                      <span className="text-sm font-medium">Tus finanzas están al día</span>
                    </div>
                  ) : (
                    financialAlerts.map((alert) => (
                      <div
                        key={alert.id}
                        className="w-full p-2.5 rounded-xl mb-1.5 flex items-start gap-2 border border-transparent hover:border-[var(--border-glass)] hover:bg-[var(--hover-bg)] transition-colors"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(alert.route);
                          }}
                          className="flex gap-3 min-w-0 flex-1 text-left bg-transparent border-0 p-0.5 cursor-pointer"
                        >
                          <i
                            aria-hidden="true"
                            className={`fa-solid ${alert.icon} text-lg mt-0.5 shrink-0 ${
                              alert.severity === 'danger' ? 'text-rose-500' : 'text-amber-500'
                            }`}
                          />
                          <div className="min-w-0 flex-1">
                            <b className="block text-[13px] mb-0.5 truncate" style={{ color: 'var(--text-main)' }}>
                              {alert.title}
                            </b>
                            <p className="text-xs leading-snug m-0 fn-money" style={{ color: 'var(--text-muted)' }}>
                              {alert.description}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAlertAsRead(alert.id);
                          }}
                          aria-label={`Marcar como leída: ${alert.title}`}
                          title="Marcar como leída"
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 cursor-pointer transition-colors hover:bg-emerald-500/15 hover:text-emerald-600 dark:hover:text-emerald-400"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <i className="fa-solid fa-check text-xs" aria-hidden="true" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Profile Avatar */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                setProfileOpen((v) => !v);
              }}
              aria-label="Abrir perfil y opciones de sesión"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              title="Perfil y cierre de sesión"
              className="rounded-full cursor-pointer transition-transform hover:scale-105 shrink-0"
            >
              <UserAvatar
                name={displayName}
                photoURL={effectivePhotoURL}
                avatarIcon={avatarIcon}
                sizeClass="w-[40px] h-[40px]"
                textClass="text-xs"
                roundedClass="rounded-full"
              />
            </button>

            <ProfileDropdown
              open={profileOpen}
              onClose={() => setProfileOpen(false)}
              anchorRef={profileRef}
              placement="bottom-right"
            />
          </div>
        </div>
      </div>
    </header>
  );
}

