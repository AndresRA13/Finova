import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useFinova } from '../../context/FinovaContext';
import { useTheme } from '../../context/ThemeContext';
import { usePWA } from '../../context/PWAContext';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { CURRENCY_OPTIONS, LANGUAGE_OPTIONS, formatCategory } from '../../utils/finance';
import { downloadExcelWorkbook, downloadJSON } from '../../utils/exportData';

export default function SettingsView() {
  const navigate = useNavigate();
  const { settings, updateSettings, exportAllUserData, resetAllUserData, transactions, accounts } =
    useFinova();
  const { isDark, setDarkMode, isPrivacy, setPrivacyMode } = useTheme();
  const {
    canInstallPWA,
    isStandalone,
    isIOS,
    isOnline,
    swReady,
    updateAvailable,
    triggerInstallPWA,
    applyUpdate,
    checkForUpdates,
  } = usePWA();
  const { user, resetPassword } = useAuth();
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();

  const handleCurrencyChange = async (currency) => {
    await updateSettings({ currency });
    showToast(`Moneda cambiada a ${currency}`, 'success');
  };

  const handleLanguageChange = async (language) => {
    await updateSettings({ language });
    showToast('Idioma guardado', 'success');
  };

  const handleDarkToggle = async (checked) => {
    setDarkMode(checked);
    await updateSettings({ theme: checked ? 'dark' : 'light' });
  };

  const handlePrivacyToggle = async (checked) => {
    setPrivacyMode(checked);
    await updateSettings({ privacyMode: checked });
  };

  const handleChangePassword = async () => {
    if (!user?.email) return;
    const res = await resetPassword(user.email);
    if (res.success) {
      await showAlert({
        title: 'Correo Enviado',
        text: `Enviamos un enlace de cambio de contraseña a ${user.email}.`,
        icon: 'success',
      });
    } else {
      await showAlert({ title: 'Error', text: res.error, icon: 'error' });
    }
  };

  const handleExportJSON = async () => {
    const data = await exportAllUserData();
    if (!data) return;
    downloadJSON(`Finova_Backup_${new Date().toISOString().split('T')[0]}.json`, data);
    showToast('Respaldo JSON descargado', 'success');
  };

  const handleExportExcel = () => {
    downloadExcelWorkbook(`Finova_Datos_${new Date().toISOString().split('T')[0]}.xls`, [
      {
        name: 'Fondos',
        headers: ['Nombre', 'Tipo', 'Saldo Inicial'],
        rows: accounts.map((a) => [a.name || '', a.type || '', Number(a.balance || 0)]),
      },
      {
        name: 'Transacciones',
        headers: ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Monto'],
        rows: transactions.map((t) => [
          t.date || '',
          t.type || '',
          formatCategory(t.category || 'other'),
          t.description || '',
          Number(t.amount || 0),
        ]),
      },
    ]);
    showToast('Archivo Excel exportado', 'success');
  };

  const handleInstallPWA = async () => {
    if (canInstallPWA) {
      const res = await triggerInstallPWA();
      if (res.outcome === 'accepted') {
        showToast('¡Finova instalada en tu dispositivo!', 'success');
      }
      return;
    }
    await showAlert({
      title: isIOS ? 'Instalar Finova en iOS' : 'Instalación PWA',
      text: isIOS
        ? 'Abre Finova desde Safari, toca "Compartir" y elige "Agregar a la pantalla de inicio".'
        : 'Usa el menú de tu navegador y selecciona "Instalar aplicación" o "Agregar a la pantalla de inicio".',
      icon: 'info',
      confirmText: 'Entendido',
    });
  };

  const handleCheckPWAUpdate = async () => {
    const res = await checkForUpdates();
    if (res.updated) {
      showToast('Nueva actualización lista para instalar', 'success');
    } else if (res.checked) {
      showToast('Finova ya está en su última versión', 'info');
    } else {
      showToast('No fue posible verificar actualizaciones', 'warning');
    }
  };

  const handleResetApp = async () => {
    const ok = await confirm({
      title: '¿Reiniciar Aplicación?',
      text: 'Se eliminarán todas tus transacciones, fondos, presupuestos, metas de ahorro, deudas y préstamos de tu cuenta. Esta acción no se puede deshacer.',
      icon: 'warning',
      confirmText: 'Sí, reiniciar todo',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await resetAllUserData();
    showToast('Todos tus registros han sido reiniciados', 'info');
  };

  return (
    <div className="animate-fadeIn space-y-5 max-w-4xl">
      <div className="fn-card p-4 sm:px-6 sm:py-5">
        <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Configuración</h2>
        <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
          Personaliza moneda, tema, privacidad, notificaciones y respaldo de tus datos
        </p>
      </div>

      {/* Preferencias Generales */}
      <div className="fn-card p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
          <i className="fa-solid fa-sliders" style={{ color: 'var(--brand-adaptive)' }} />
          Preferencias Generales
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Moneda
            </label>
            <select
              value={settings.currency || 'COP'}
              onChange={(e) => handleCurrencyChange(e.target.value)}
              className="fn-select"
            >
              {CURRENCY_OPTIONS.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Idioma
            </label>
            <select
              value={settings.language || 'es'}
              onChange={(e) => handleLanguageChange(e.target.value)}
              className="fn-select"
            >
              {LANGUAGE_OPTIONS.map((l) => (
                <option key={l.value} value={l.value}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Apariencia y Privacidad */}
      <div className="fn-card p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
          <i className="fa-solid fa-palette" style={{ color: 'var(--brand-adaptive)' }} />
          Apariencia y Privacidad
        </h3>

        <label
          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <span className="text-sm font-semibold">Activar Modo Oscuro (Dark Mode)</span>
          <input
            type="checkbox"
            checked={isDark}
            onChange={(e) => handleDarkToggle(e.target.checked)}
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label
          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <span className="text-sm font-semibold">
            Activar Modo Privacidad (Ocultar Saldos)
          </span>
          <input
            type="checkbox"
            checked={isPrivacy}
            onChange={(e) => handlePrivacyToggle(e.target.checked)}
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      {/* Notificaciones */}
      <div className="fn-card p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
          <i className="fa-solid fa-bell" style={{ color: 'var(--brand-adaptive)' }} />
          Notificaciones
        </h3>

        <label
          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <span className="text-sm font-semibold">Activar notificaciones</span>
          <input
            type="checkbox"
            checked={Boolean(settings.notifications)}
            onChange={(e) => updateSettings({ notifications: e.target.checked })}
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label
          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <span className="text-sm font-semibold">Resumen diario</span>
          <input
            type="checkbox"
            checked={Boolean(settings.dailySummary)}
            onChange={(e) => updateSettings({ dailySummary: e.target.checked })}
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </label>

        <label
          className="flex items-center justify-between gap-3 p-3.5 rounded-2xl border cursor-pointer"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <span className="text-sm font-semibold">Alertas de presupuesto</span>
          <input
            type="checkbox"
            checked={settings.budgetAlerts !== false}
            onChange={(e) => updateSettings({ budgetAlerts: e.target.checked })}
            className="w-5 h-5 accent-emerald-600 cursor-pointer"
          />
        </label>
      </div>

      {/* Perfil de Usuario */}
      <div className="fn-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-extrabold m-0">Perfil de Usuario</h3>
          <p className="text-xs m-0 mt-1" style={{ color: 'var(--text-muted)' }}>
            Edita tu nombre, avatar, bloqueo por PIN y opciones de seguridad.
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/profile')}
          className="fn-btn-primary px-4 py-2.5 text-xs shrink-0 self-start sm:self-auto"
        >
          <i className="fa-solid fa-user-pen" /> Ver Perfil
        </button>
      </div>

      {/* Aplicación Web Progresiva (PWA) */}
      <div className="fn-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
            <i className="fa-solid fa-mobile-screen-button" style={{ color: 'var(--brand-adaptive)' }} />
            Aplicación Web Progresiva (PWA)
          </h3>
          <div className="flex items-center gap-2">
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                swReady
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-zinc-500/15 text-zinc-500'
              }`}
            >
              {swReady ? 'Motor Offline Activo' : 'Inicializando SW'}
            </span>
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                isOnline
                  ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                  : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
              }`}
            >
              {isOnline ? 'En línea' : 'Sin conexión'}
            </span>
          </div>
        </div>

        <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
          {isStandalone
            ? 'Finova se está ejecutando en modo aplicación instalada independiente.'
            : 'Instala Finova en tu pantalla de inicio o escritorio para abrirla a pantalla completa y trabajar sin conexión.'}
        </p>

        <div className="flex flex-wrap gap-2.5">
          {!isStandalone && (
            <button
              type="button"
              onClick={handleInstallPWA}
              className="fn-btn-primary px-4 py-2.5 text-xs"
            >
              <i className="fa-solid fa-download" /> Instalar Finova App
            </button>
          )}
          {updateAvailable ? (
            <button
              type="button"
              onClick={applyUpdate}
              className="fn-btn-primary px-4 py-2.5 text-xs"
            >
              <i className="fa-solid fa-rotate" /> Aplicar Actualización
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCheckPWAUpdate}
              className="fn-btn-secondary px-4 py-2.5 text-xs"
            >
              <i className="fa-solid fa-arrows-rotate" /> Buscar Actualizaciones
            </button>
          )}
        </div>
      </div>

      {/* Seguridad y Respaldo */}
      <div className="fn-card p-5 sm:p-6 space-y-4">
        <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
          <i className="fa-solid fa-shield-halved" style={{ color: 'var(--brand-adaptive)' }} />
          Seguridad y Respaldo
        </h3>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleChangePassword}
            className="fn-btn-secondary px-4 py-2.5 text-xs"
          >
            <i className="fa-solid fa-key" /> Cambiar Contraseña
          </button>

          <button
            type="button"
            onClick={handleExportJSON}
            className="fn-btn-primary px-4 py-2.5 text-xs"
          >
            <i className="fa-solid fa-download" /> Exportar Respaldo (JSON)
          </button>

          <button
            type="button"
            onClick={handleExportExcel}
            className="fn-btn-secondary px-4 py-2.5 text-xs"
          >
            <i className="fa-solid fa-file-excel text-emerald-600" /> Exportar Excel
          </button>

          <button
            type="button"
            onClick={handleResetApp}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer inline-flex items-center gap-2"
          >
            <i className="fa-solid fa-triangle-exclamation" /> Reiniciar Aplicación
          </button>
        </div>
      </div>
    </div>
  );
}

