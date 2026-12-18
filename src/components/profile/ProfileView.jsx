import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useFinova } from '../../context/FinovaContext';
import { usePWA } from '../../context/PWAContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import UserAvatar from '../common/UserAvatar';
import PinSetupModal from '../common/PinSetupModal';
import { AVATAR_PRESETS } from '../../utils/finance';

function ProfileContent({ user, avatarIcon }) {
  const { updateUserProfile, resetPassword, logout } = useAuth();
  const { transactions, budgets, stats, pinEnabled, disablePin } = useFinova();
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
  const { showAlert, confirm } = useConfirm();
  const { showToast } = useToast();

  const [name, setName] = useState(user?.displayName || user?.email?.split('@')[0] || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [selectedIcon, setSelectedIcon] = useState(avatarIcon || 'user');
  const [saving, setSaving] = useState(false);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const nameInputRef = useRef(null);

  const email = user?.email || '';
  const uid = user?.uid || '';

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      await showAlert({
        title: 'Atención',
        text: 'Por favor ingresa un nombre válido.',
        icon: 'warning',
      });
      return;
    }

    setSaving(true);
    const res = await updateUserProfile({
      name,
      photoURL,
      selectedAvatarIcon: selectedIcon,
    });
    setSaving(false);

    if (res.success) {
      showToast('¡Perfil actualizado con éxito!', 'success');
    } else {
      await showAlert({ title: 'Error al actualizar', text: res.error, icon: 'error' });
    }
  };

  const handleSelectPreset = (key) => {
    setSelectedIcon(key);
    setPhotoURL('');
  };

  const handleInstallPWA = async () => {
    if (isStandalone) {
      showToast('Finova ya está ejecutándose como app instalada', 'success');
      return;
    }
    if (canInstallPWA) {
      const res = await triggerInstallPWA();
      if (res.outcome === 'accepted') {
        showToast('¡Finova instalada en tu dispositivo!', 'success');
      }
      return;
    }
    await showAlert({
      title: isIOS ? 'Instalar en iPhone / iPad' : 'Instalación PWA',
      text: isIOS
        ? 'Abre esta página en Safari, toca el ícono "Compartir" y selecciona "Agregar a la pantalla de inicio".'
        : 'Para instalar Finova en tu dispositivo, abre el menú de tu navegador y selecciona "Agregar a la pantalla de inicio" o "Instalar aplicación".',
      icon: 'info',
      confirmText: 'Entendido',
    });
  };

  const handleCheckUpdate = async () => {
    const res = await checkForUpdates();
    if (res.updated) {
      showToast('Nueva actualización encontrada', 'success');
    } else if (res.checked) {
      showToast('Tienes la última versión instalada', 'info');
    } else {
      showToast('No se pudo verificar actualizaciones sin conexión', 'warning');
    }
  };

  const handleDisablePin = async () => {
    const ok = await confirm({
      title: '¿Desactivar PIN de Seguridad?',
      text: 'Cualquier persona con acceso a tu dispositivo podrá abrir la app directamente.',
      icon: 'warning',
      confirmText: 'Sí, Desactivar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await disablePin();
    showToast('El bloqueo por PIN ha sido desactivado', 'info');
  };

  const handleSendResetEmail = async () => {
    if (!email) return;
    const res = await resetPassword(email);
    if (res.success) {
      await showAlert({
        title: 'Correo Enviado',
        text: `Hemos enviado las instrucciones para restablecer tu contraseña a: ${email}`,
        icon: 'info',
      });
    } else {
      await showAlert({ title: 'Error', text: res.error, icon: 'error' });
    }
  };

  const handleCopyUid = async () => {
    if (!uid) return;
    await navigator.clipboard.writeText(uid);
    showToast('ID de usuario copiado', 'success');
  };

  const handleLogout = async () => {
    const ok = await confirm({
      title: '¿Cerrar sesión?',
      text: 'Saldrás de tu cuenta de Finova.',
      icon: 'question',
      confirmText: 'Sí, salir',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (ok) await logout();
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Hero Card */}
      <div className="fn-card overflow-hidden">
        <div
          className="h-28 sm:h-36 w-full"
          style={{
            background: 'linear-gradient(135deg, #022c22 0%, #059669 55%, #10b981 100%)',
          }}
        />
        <div className="px-5 pb-6 sm:px-8 flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 sm:-mt-14">
          <div className="relative shrink-0 self-start">
            <UserAvatar
              name={name || 'Finova'}
              photoURL={photoURL}
              avatarIcon={selectedIcon}
              sizeClass="w-24 h-24 sm:w-28 sm:h-28"
              textClass="text-2xl sm:text-3xl"
              roundedClass="rounded-3xl border-4 border-[var(--bg-card)] shadow-xl"
            />
            <button
              type="button"
              onClick={() => nameInputRef.current?.focus()}
              title="Cambiar Avatar"
              aria-label="Editar perfil"
              className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md cursor-pointer border-2 border-[var(--bg-card)] hover:bg-emerald-700"
            >
              <i className="fa-solid fa-camera text-xs" />
            </button>
          </div>

          <div className="min-w-0 flex-1 pt-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-xl sm:text-2xl font-extrabold m-0 truncate">
                {name || 'Usuario Finova'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/14 text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1">
                <i className="fa-solid fa-circle-check" /> Cuenta Activa
              </span>
            </div>
            <p className="text-sm m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              {email}
            </p>
            <div className="flex flex-wrap gap-2 mt-2.5">
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-muted)' }}
              >
                <i className="fa-solid fa-cloud" /> Sincronizado con Firebase
              </span>
              <span
                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5"
                style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-muted)' }}
              >
                <i className="fa-solid fa-shield-halved" /> Autenticación Segura
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 3 Quick Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-receipt" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Transacciones Totales
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{transactions.length}</h3>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-wallet" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Presupuestos Activos
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{budgets.length}</h3>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-piggy-bank" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Tasa de Ahorro
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{stats.savingsRate}%</h3>
          </div>
        </div>
      </div>

      {/* Edit & Security Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="fn-card p-5 sm:p-6">
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-base">
              <i className="fa-solid fa-user-gear" />
            </div>
            <h3 className="text-base font-extrabold m-0">Editar Información Personal</h3>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <i className="fa-solid fa-user mr-1.5" /> Nombre Completo
              </label>
              <input
                ref={nameInputRef}
                type="text"
                required
                placeholder="Tu nombre y apellido"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="fn-input"
              />
            </div>

            <div>
              <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <i className="fa-solid fa-envelope mr-1.5" /> Correo Electrónico
              </label>
              <input
                type="email"
                value={email}
                readOnly
                disabled
                className="fn-input opacity-70 cursor-not-allowed"
              />
              <small className="text-[11px] block mt-1" style={{ color: 'var(--text-muted)' }}>
                El correo está registrado en tu cuenta de Firebase.
              </small>
            </div>

            <div>
              <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
                <i className="fa-solid fa-icons mr-1.5" /> Elegir Icono de Avatar
              </label>
              <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                {AVATAR_PRESETS.map((preset) => {
                  const isActive = !photoURL.trim() && selectedIcon === preset.key;
                  return (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => handleSelectPreset(preset.key)}
                      title={preset.label}
                      className={`h-11 rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
                        isActive
                          ? 'border-emerald-500 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 scale-105 shadow-xs'
                          : 'hover:border-[var(--border-control)]'
                      }`}
                      style={
                        !isActive
                          ? { backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }
                          : undefined
                      }
                    >
                      {preset.isLogo ? (
                        <img
                          src="/assets/images/Finova.png"
                          alt="Finova"
                          className="w-6 h-6 rounded-md object-contain"
                        />
                      ) : (
                        <i className={`fa-solid ${preset.icon} text-sm`} />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                <i className="fa-solid fa-image mr-1.5" /> URL de Foto Personal (Opcional)
              </label>
              <input
                type="url"
                placeholder="https://ejemplo.com/foto.jpg"
                value={photoURL}
                onChange={(e) => setPhotoURL(e.target.value)}
                className="fn-input"
              />
            </div>

            <button type="submit" disabled={saving} className="fn-btn-primary w-full py-3 text-sm">
              <i className="fa-solid fa-floppy-disk" />
              {saving ? 'Guardando...' : 'Guardar Cambios de Perfil'}
            </button>
          </form>
        </div>

        <div className="fn-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-base">
              <i className="fa-solid fa-lock" />
            </div>
            <h3 className="text-base font-extrabold m-0">Seguridad &amp; Datos de Sesión</h3>
          </div>

          <div
            className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <div className="flex items-center gap-3">
              <img
                src="/assets/icons/icon-192x192.png"
                alt="Finova Icon"
                className="w-12 h-12 rounded-xl object-contain bg-black shrink-0 border border-emerald-500/30"
              />
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold m-0">Aplicación Web Progresiva (PWA)</h4>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isStandalone
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-zinc-500/15 text-zinc-500'
                    }`}
                  >
                    {isStandalone ? 'Instalada' : 'Modo Navegador'}
                  </span>
                  {swReady && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      {isOnline ? 'Lista Offline' : 'Sin Conexión'}
                    </span>
                  )}
                </div>
                <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {isStandalone
                    ? 'Estás usando Finova como aplicación instalada con soporte offline.'
                    : 'Instala Finova en tu dispositivo para acceder como app nativa y usarla sin conexión.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {updateAvailable && (
                <button
                  type="button"
                  onClick={applyUpdate}
                  className="fn-btn-primary px-3.5 py-2 text-xs"
                >
                  <i className="fa-solid fa-rotate" /> Actualizar
                </button>
              )}
              {!isStandalone && (
                <button
                  type="button"
                  onClick={handleInstallPWA}
                  className="fn-btn-secondary px-3.5 py-2 text-xs"
                >
                  <i className="fa-solid fa-download" /> Instalar App
                </button>
              )}
              <button
                type="button"
                onClick={handleCheckUpdate}
                className="fn-btn-secondary px-3 py-2 text-xs"
                title="Buscar actualizaciones"
              >
                <i className="fa-solid fa-arrows-rotate" />
              </button>
            </div>
          </div>

          <div
            className="p-3.5 rounded-2xl border space-y-2.5"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-bold m-0">Bloqueo por PIN de Seguridad</h4>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  pinEnabled
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-zinc-500/15 text-zinc-500'
                }`}
              >
                {pinEnabled ? 'Activado' : 'Desactivado'}
              </span>
            </div>
            <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
              Protege Finova con un PIN de 4 dígitos al abrir la app o al volver desde segundo plano en tu teléfono o PC.
            </p>
            <div className="flex flex-wrap gap-2">
              {!pinEnabled ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsChangingPin(false);
                    setPinModalOpen(true);
                  }}
                  className="fn-btn-primary px-3.5 py-2 text-xs"
                >
                  <i className="fa-solid fa-key" /> Configurar PIN
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingPin(true);
                      setPinModalOpen(true);
                    }}
                    className="fn-btn-secondary px-3.5 py-2 text-xs"
                  >
                    <i className="fa-solid fa-pen" /> Cambiar PIN
                  </button>
                  <button
                    type="button"
                    onClick={handleDisablePin}
                    className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <i className="fa-solid fa-shield-halved" /> Desactivar
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
            <div>
              <h4 className="text-sm font-bold m-0">Restablecer Contraseña</h4>
              <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Enviar correo con instrucciones para actualizar tu contraseña.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSendResetEmail}
              className="fn-btn-secondary px-3.5 py-2 text-xs shrink-0"
            >
              <i className="fa-solid fa-envelope-open-text" /> Enviar Correo
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
            <div className="min-w-0">
              <h4 className="text-sm font-bold m-0">Identificador Único (Firebase UID)</h4>
              <p className="text-xs font-mono m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                {uid || 'Sin sesión activa'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyUid}
              className="fn-btn-secondary px-3.5 py-2 text-xs shrink-0"
            >
              <i className="fa-solid fa-copy" /> Copiar
            </button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
            <div>
              <h4 className="text-sm font-bold m-0">Estado de Sesión</h4>
              <p className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 m-0 mt-0.5">
                <i className="fa-solid fa-circle-check mr-1" /> Sesión activa en Finova
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer inline-flex items-center gap-1.5 shrink-0"
            >
              <i className="fa-solid fa-right-from-bracket" /> Cerrar Sesión
            </button>
          </div>
        </div>
      </div>

      <PinSetupModal
        open={pinModalOpen}
        isChange={isChangingPin}
        onClose={() => setPinModalOpen(false)}
      />
    </div>
  );
}

export default function ProfileView() {
  const { user, avatarIcon } = useAuth();
  const profileKey = `${user?.uid || 'anon'}-${user?.displayName || ''}-${user?.photoURL || ''}-${avatarIcon || ''}`;
  return <ProfileContent key={profileKey} user={user} avatarIcon={avatarIcon} />;
}
