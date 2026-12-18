import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useFinova } from '../../context/FinovaContext';
import { usePWA } from '../../context/PWAContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import UserAvatar from '../common/UserAvatar';
import PinSetupModal from '../common/PinSetupModal';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { AVATAR_PRESETS } from '../../utils/finance';
import { downloadJSON } from '../../utils/exportData';
import { checkBiometricAvailability } from '../../utils/biometric';
import {
  BANNER_THEMES,
  COUNTRY_OPTIONS,
  FINANCIAL_GOALS,
  LOCK_TIMEOUT_OPTIONS,
  TIMEZONE_OPTIONS,
  compressImageToDataURL,
  computeProfileCompletion,
  detectBrowserTimezone,
  detectDeviceInfo,
  formatAuthDate,
  getBannerTheme,
} from '../../utils/profile';

function getDeviceIcon(deviceType) {
  if (deviceType === 'mobile') return 'fa-mobile-screen-button';
  if (deviceType === 'tablet') return 'fa-tablet-screen-button';
  return 'fa-desktop';
}

function ProfileContent({ user, avatarIcon, profileData, loginHistory }) {
  const {
    updateUserProfile,
    resetPassword,
    sendVerificationEmail,
    refreshAuthUser,
    changePasswordWithCurrent,
    deleteUserAccount,
    logout,
  } = useAuth();
  const {
    transactions,
    budgets,
    stats,
    lockEnabled,
    pinEnabled,
    biometricEnabled,
    lockTimeoutSec,
    updateLockTimeout,
    setupBiometric,
    disableSecurityLock,
    exportAllUserData,
  } = useFinova();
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

  // Personal identity form state
  const [name, setName] = useState(user?.displayName || user?.email?.split('@')[0] || '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
  const [customPhoto, setCustomPhoto] = useState(profileData?.customPhoto || '');
  const [selectedIcon, setSelectedIcon] = useState(avatarIcon || 'user');
  const [phone, setPhone] = useState(profileData?.phone || '');
  const [country, setCountry] = useState(profileData?.country || 'Colombia');
  const [timezone, setTimezone] = useState(profileData?.timezone || detectBrowserTimezone());
  const [occupation, setOccupation] = useState(profileData?.occupation || '');
  const [financialGoal, setFinancialGoal] = useState(profileData?.financialGoal || '');
  const [bio, setBio] = useState(profileData?.bio || '');
  const [bannerTheme, setBannerTheme] = useState(profileData?.bannerTheme || 'emerald');
  const [showUrlField, setShowUrlField] = useState(Boolean(user?.photoURL && !profileData?.customPhoto));
  const [saving, setSaving] = useState(false);
  const [processingPhoto, setProcessingPhoto] = useState(false);

  // Firebase Auth verification state
  const [sendingVerification, setSendingVerification] = useState(false);
  const [checkingVerification, setCheckingVerification] = useState(false);

  // Security & Biometric state
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [isChangingPin, setIsChangingPin] = useState(false);
  const [settingUpBio, setSettingUpBio] = useState(false);
  const [bioAvailability, setBioAvailability] = useState({
    checked: false,
    available: false,
    reason: '',
  });

  // In-app password change modal state
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  // Delete account modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [exportingBackup, setExportingBackup] = useState(false);

  const nameInputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    checkBiometricAvailability().then((res) => {
      if (!cancelled) {
        setBioAvailability({
          checked: true,
          available: res.available,
          reason: res.reason || '',
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const email = user?.email || '';
  const uid = user?.uid || '';
  const emailVerified = Boolean(user?.emailVerified);
  const providers = useMemo(
    () => (user?.providerData || []).map((p) => p.providerId),
    [user?.providerData]
  );
  const usesPassword = providers.includes('password');
  const usesGoogle = providers.includes('google.com');
  const providerLabel = usesGoogle && usesPassword
    ? 'Google y Correo'
    : usesGoogle
      ? 'Google'
      : 'Correo y contraseña';

  const previewPhoto = (customPhoto || photoURL || '').trim();
  const activeBanner = getBannerTheme(bannerTheme);

  const completion = useMemo(
    () =>
      computeProfileCompletion({
        name,
        hasPhoto: Boolean(previewPhoto || (selectedIcon && selectedIcon !== 'user')),
        phone,
        country,
        occupation,
        financialGoal,
        bio,
      }),
    [name, previewPhoto, selectedIcon, phone, country, occupation, financialGoal, bio]
  );

  const handlePhotoFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessingPhoto(true);
    try {
      const compressed = await compressImageToDataURL(file, 256, 0.82);
      setCustomPhoto(compressed);
      setPhotoURL('');
      showToast('Foto cargada. Recuerda guardar los cambios.', 'info');
    } catch (err) {
      await showAlert({
        title: 'Imagen no válida',
        text: err.message || 'No se pudo procesar la foto seleccionada.',
        icon: 'warning',
      });
    } finally {
      setProcessingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setCustomPhoto('');
    setPhotoURL('');
    showToast('Foto removida. Guarda para aplicar el cambio.', 'info');
  };

  const handleSelectPreset = (key) => {
    setSelectedIcon(key);
    setCustomPhoto('');
    setPhotoURL('');
  };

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
      photoURL: customPhoto ? '' : photoURL,
      customPhoto,
      selectedAvatarIcon: selectedIcon,
      phone,
      country,
      timezone,
      occupation,
      bio,
      financialGoal,
      bannerTheme,
    });
    setSaving(false);

    if (res.success) {
      showToast('¡Perfil actualizado con éxito!', 'success');
    } else {
      await showAlert({ title: 'Error al actualizar', text: res.error, icon: 'error' });
    }
  };

  const handleSendVerification = async () => {
    setSendingVerification(true);
    const res = await sendVerificationEmail();
    setSendingVerification(false);

    if (res.alreadyVerified) {
      await refreshAuthUser();
      showToast('Tu correo ya está verificado', 'success');
      return;
    }

    if (res.success) {
      await showAlert({
        title: 'Correo de Verificación Enviado',
        text: `Enviamos un enlace de verificación a ${email}. Revisa tu bandeja de entrada o spam y luego pulsa "Ya verifiqué".`,
        icon: 'info',
        confirmText: 'Entendido',
      });
    } else {
      await showAlert({ title: 'No se pudo enviar', text: res.error, icon: 'warning' });
    }
  };

  const handleCheckVerification = async () => {
    setCheckingVerification(true);
    const res = await refreshAuthUser();
    setCheckingVerification(false);
    if (res.success && res.emailVerified) {
      showToast('¡Correo verificado correctamente!', 'success');
    } else if (res.success) {
      showToast('Tu correo aún aparece pendiente de verificación', 'info');
    } else {
      showToast('No fue posible actualizar el estado de la cuenta', 'warning');
    }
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

  const handleSetupBiometric = async () => {
    setSettingUpBio(true);
    const res = await setupBiometric();
    setSettingUpBio(false);

    if (res.success) {
      await showAlert({
        title: '¡Huella Digital Activada!',
        text: pinEnabled
          ? 'Tu aplicación ahora se desbloqueará únicamente con tu huella digital. El código PIN anterior fue desactivado.'
          : 'Tu aplicación ahora se desbloqueará únicamente con la huella digital de este dispositivo.',
        icon: 'success',
        confirmText: 'Entendido',
      });
      return;
    }

    if (!res.cancelled) {
      await showAlert({
        title: 'No se pudo activar la huella',
        text: res.error || 'Verifica que tu dispositivo tenga sensor biométrico configurado.',
        icon: 'warning',
        confirmText: 'Entendido',
      });
    } else {
      showToast('Activación de huella cancelada', 'info');
    }
  };

  const handleDisableSecurityLock = async () => {
    const label = biometricEnabled ? 'Huella Digital' : 'PIN de Seguridad';
    const ok = await confirm({
      title: `¿Desactivar ${label}?`,
      text: 'Cualquier persona con acceso a tu dispositivo podrá abrir la app directamente.',
      icon: 'warning',
      confirmText: 'Sí, Desactivar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await disableSecurityLock();
    showToast(`El bloqueo por ${biometricEnabled ? 'huella' : 'PIN'} ha sido desactivado`, 'info');
  };

  const handleTimeoutChange = async (seconds) => {
    await updateLockTimeout(seconds);
    const option = LOCK_TIMEOUT_OPTIONS.find((o) => o.value === Number(seconds));
    showToast(`Auto-bloqueo configurado: ${option?.label || 'Actualizado'}`, 'success');
  };

  const handleChangePasswordSubmit = async (e) => {
    e.preventDefault();
    if (newPwd.length < 6) {
      await showAlert({
        title: 'Contraseña muy corta',
        text: 'La nueva contraseña debe tener al menos 6 caracteres.',
        icon: 'warning',
      });
      return;
    }
    if (newPwd !== confirmPwd) {
      await showAlert({
        title: 'Las contraseñas no coinciden',
        text: 'Verifica que la confirmación sea idéntica a la nueva contraseña.',
        icon: 'warning',
      });
      return;
    }

    setChangingPwd(true);
    const res = await changePasswordWithCurrent({ currentPassword: currentPwd, newPassword: newPwd });
    setChangingPwd(false);

    if (res.success) {
      setPwdModalOpen(false);
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      await showAlert({
        title: '¡Contraseña Actualizada!',
        text: 'Tu contraseña se ha actualizado correctamente.',
        icon: 'success',
      });
    } else {
      await showAlert({ title: 'No se pudo cambiar', text: res.error, icon: 'error' });
    }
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

  const handleExportBackup = async () => {
    setExportingBackup(true);
    try {
      const data = await exportAllUserData();
      if (!data) return;
      downloadJSON(`Finova_Backup_${new Date().toISOString().split('T')[0]}.json`, data);
      showToast('Respaldo JSON descargado', 'success');
    } finally {
      setExportingBackup(false);
    }
  };

  const handleDeleteAccountSubmit = async (e) => {
    e.preventDefault();
    if (deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR') {
      await showAlert({
        title: 'Confirmación requerida',
        text: 'Escribe exactamente ELIMINAR para confirmar la eliminación definitiva.',
        icon: 'warning',
      });
      return;
    }

    setDeletingAccount(true);
    const res = await deleteUserAccount({
      currentPassword: usesPassword ? deletePassword : '',
    });
    setDeletingAccount(false);

    if (res.success) {
      setDeleteModalOpen(false);
      showToast('Tu cuenta y datos han sido eliminados definitivamente.', 'info');
      return;
    }

    if (!res.cancelled) {
      await showAlert({
        title: 'No se pudo eliminar la cuenta',
        text: res.error || 'Ocurrió un error al intentar eliminar tu cuenta.',
        icon: 'error',
      });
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
      {/* Hidden device/camera image input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoFileChange}
        className="hidden"
        aria-label="Seleccionar foto de perfil"
      />

      {/* Hero Card with selectable gradient banner & profile completion */}
      <div className="fn-card overflow-hidden">
        <div
          className="h-32 sm:h-40 w-full relative transition-all duration-300"
          style={{ background: activeBanner.gradient }}
        >
          <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-1.5 bg-black/30 backdrop-blur-md px-2.5 py-1.5 rounded-full border border-white/15">
            {BANNER_THEMES.map((theme) => {
              const active = bannerTheme === theme.key;
              return (
                <button
                  key={theme.key}
                  type="button"
                  onClick={() => setBannerTheme(theme.key)}
                  title={`Portada: ${theme.label}`}
                  aria-label={`Cambiar portada a ${theme.label}`}
                  className={`w-4 h-4 rounded-full cursor-pointer transition-transform border ${
                    active ? 'scale-125 border-white ring-2 ring-white/40' : 'border-white/40 hover:scale-110'
                  }`}
                  style={{ backgroundColor: theme.swatch }}
                />
              );
            })}
          </div>
        </div>

        <div className="px-5 pb-6 sm:px-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5 -mt-12 sm:-mt-14">
          <div className="flex flex-col sm:flex-row sm:items-end gap-4 min-w-0">
            <div className="relative shrink-0 self-start">
              <UserAvatar
                name={name || 'Finova'}
                photoURL={previewPhoto}
                avatarIcon={selectedIcon}
                sizeClass="w-24 h-24 sm:w-28 sm:h-28"
                textClass="text-2xl sm:text-3xl"
                roundedClass="rounded-3xl border-4 border-[var(--bg-card)] shadow-xl"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={processingPhoto}
                title="Subir foto desde dispositivo o cámara"
                aria-label="Subir foto de perfil"
                className="absolute -bottom-1 -right-1 w-9 h-9 rounded-full bg-emerald-600 text-white flex items-center justify-center shadow-md cursor-pointer border-2 border-[var(--bg-card)] hover:bg-emerald-700 disabled:opacity-60"
              >
                <i className={`fa-solid ${processingPhoto ? 'fa-spinner fa-spin' : 'fa-camera'} text-xs`} />
              </button>
            </div>

            <div className="min-w-0 pt-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold m-0 truncate">
                  {name || 'Usuario Finova'}
                </h2>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 ${
                    emailVerified
                      ? 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  <i className={`fa-solid ${emailVerified ? 'fa-circle-check' : 'fa-clock'}`} />
                  {emailVerified ? 'Correo Verificado' : 'Verificación Pendiente'}
                </span>
              </div>
              <p className="text-sm m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                {email}
                {occupation ? ` · ${occupation}` : ''}
              </p>
              <div className="flex flex-wrap gap-2 mt-2.5">
                <span
                  className="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5"
                  style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-muted)' }}
                >
                  <i className={usesGoogle ? 'fa-brands fa-google' : 'fa-solid fa-envelope'} />
                  {providerLabel}
                </span>
                {country && (
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5"
                    style={{ backgroundColor: 'var(--input-bg)', color: 'var(--text-muted)' }}
                  >
                    <i className="fa-solid fa-location-dot" />
                    {country}
                  </span>
                )}
                {financialGoal && (
                  <span
                    className="px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5"
                    style={{ backgroundColor: 'var(--accent-brand-dim)', color: 'var(--brand-adaptive)' }}
                  >
                    <i className="fa-solid fa-bullseye" />
                    {financialGoal}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Profile Completion Meter */}
          <div
            className="w-full lg:w-[230px] shrink-0 rounded-2xl p-3.5 border"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span>Perfil completado</span>
              <span style={{ color: completion.pct === 100 ? '#10b981' : 'var(--brand-adaptive)' }}>
                {completion.pct}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full overflow-hidden bg-black/10 dark:bg-white/10">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${completion.pct}%`,
                  background:
                    completion.pct === 100
                      ? 'linear-gradient(90deg, #10b981, #34d399)'
                      : 'linear-gradient(90deg, #059669, #10b981)',
                }}
              />
            </div>
            <p className="text-[11px] m-0 mt-1.5 leading-snug" style={{ color: 'var(--text-muted)' }}>
              {completion.missing.length === 0
                ? 'Tu perfil profesional está completo.'
                : `Falta: ${completion.missing.slice(0, 2).join(', ')}${completion.missing.length > 2 ? '...' : ''}`}
            </p>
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

      {/* Main 2-column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-start">
        {/* LEFT COLUMN: Identity + Auth Metadata */}
        <div className="space-y-5">
          {/* Edit Personal Info */}
          <div className="fn-card p-5 sm:p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-base">
                <i className="fa-solid fa-user-gear" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Identidad e Información Personal</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Actualiza tu foto, datos de contacto y objetivo financiero
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Photo Upload Controls */}
              <div
                className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center gap-3"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <UserAvatar
                  name={name || 'Finova'}
                  photoURL={previewPhoto}
                  avatarIcon={selectedIcon}
                  sizeClass="w-14 h-14"
                  textClass="text-base"
                  roundedClass="rounded-2xl"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold m-0">Foto de Perfil</p>
                  <p className="text-[11px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    JPG, PNG o WebP. Se recorta y comprime automáticamente.
                  </p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={processingPhoto}
                      className="fn-btn-primary px-3 py-1.5 text-[11px]"
                    >
                      <i className={`fa-solid ${processingPhoto ? 'fa-spinner fa-spin' : 'fa-upload'}`} />
                      {processingPhoto ? 'Procesando...' : 'Subir foto'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowUrlField((v) => !v)}
                      className="fn-btn-secondary px-3 py-1.5 text-[11px]"
                    >
                      <i className="fa-solid fa-link" /> URL
                    </button>
                    {previewPhoto && (
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="px-3 py-1.5 rounded-xl text-[11px] font-bold text-rose-500 hover:bg-rose-500/10 cursor-pointer transition"
                      >
                        <i className="fa-solid fa-trash-can mr-1" /> Quitar
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {showUrlField && (
                <div>
                  <label
                    htmlFor="profile-photo-url"
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    URL de Foto Externa (Opcional)
                  </label>
                  <input
                    id="profile-photo-url"
                    type="url"
                    placeholder="https://ejemplo.com/foto.jpg"
                    value={photoURL}
                    onChange={(e) => {
                      setPhotoURL(e.target.value);
                      if (e.target.value.trim()) setCustomPhoto('');
                    }}
                    className="fn-input"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="profile-name"
                  className="text-xs font-bold block mb-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <i className="fa-solid fa-user mr-1.5" /> Nombre Completo
                </label>
                <input
                  id="profile-name"
                  ref={nameInputRef}
                  type="text"
                  required
                  placeholder="Tu nombre y apellido"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="fn-input"
                />
              </div>

              {/* Email + Verification */}
              <div>
                <label
                  htmlFor="profile-email"
                  className="text-xs font-bold block mb-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <i className="fa-solid fa-envelope mr-1.5" /> Correo Electrónico
                </label>
                <input
                  id="profile-email"
                  type="email"
                  value={email}
                  readOnly
                  disabled
                  className="fn-input opacity-75 cursor-not-allowed"
                />
                {!emailVerified && (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleSendVerification}
                      disabled={sendingVerification}
                      className="px-3 py-1.5 rounded-xl text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/35 hover:bg-amber-500/25 cursor-pointer inline-flex items-center gap-1.5 transition"
                    >
                      <i className="fa-solid fa-paper-plane" />
                      {sendingVerification ? 'Enviando...' : 'Verificar correo'}
                    </button>
                    <button
                      type="button"
                      onClick={handleCheckVerification}
                      disabled={checkingVerification}
                      className="fn-btn-secondary px-3 py-1.5 text-[11px]"
                    >
                      <i className={`fa-solid fa-arrows-rotate ${checkingVerification ? 'fa-spin' : ''}`} />
                      Ya verifiqué
                    </button>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="profile-phone"
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <i className="fa-solid fa-phone mr-1.5" /> Teléfono / WhatsApp
                  </label>
                  <input
                    id="profile-phone"
                    type="tel"
                    placeholder="+57 300 000 0000"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="fn-input"
                  />
                </div>

                <div>
                  <label
                    htmlFor="profile-occupation"
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <i className="fa-solid fa-briefcase mr-1.5" /> Ocupación
                  </label>
                  <input
                    id="profile-occupation"
                    type="text"
                    placeholder="Ej. Ingeniero, Emprendedor"
                    value={occupation}
                    onChange={(e) => setOccupation(e.target.value)}
                    className="fn-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="profile-country"
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <i className="fa-solid fa-earth-americas mr-1.5" /> País
                  </label>
                  <select
                    id="profile-country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="fn-select"
                  >
                    {COUNTRY_OPTIONS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="profile-timezone"
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <i className="fa-solid fa-clock mr-1.5" /> Zona Horaria
                  </label>
                  <select
                    id="profile-timezone"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    className="fn-select"
                  >
                    {!TIMEZONE_OPTIONS.some((t) => t.value === timezone) && (
                      <option value={timezone}>{timezone}</option>
                    )}
                    {TIMEZONE_OPTIONS.map((tz) => (
                      <option key={tz.value} value={tz.value}>
                        {tz.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="profile-goal"
                  className="text-xs font-bold block mb-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <i className="fa-solid fa-bullseye mr-1.5" /> Objetivo Financiero Principal
                </label>
                <select
                  id="profile-goal"
                  value={financialGoal}
                  onChange={(e) => setFinancialGoal(e.target.value)}
                  className="fn-select"
                >
                  <option value="">Selecciona tu prioridad...</option>
                  {FINANCIAL_GOALS.map((goal) => (
                    <option key={goal} value={goal}>
                      {goal}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-bio"
                  className="text-xs font-bold block mb-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <i className="fa-solid fa-pen-nib mr-1.5" /> Descripción Breve
                </label>
                <textarea
                  id="profile-bio"
                  rows={2}
                  maxLength={180}
                  placeholder="Una nota corta sobre tus metas o perfil financiero..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="fn-input resize-none"
                />
                <div className="text-[11px] text-right mt-1" style={{ color: 'var(--text-muted)' }}>
                  {bio.length}/180
                </div>
              </div>

              <div>
                <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-icons mr-1.5" /> Icono de Avatar Alternativo
                </label>
                <div className="grid grid-cols-5 sm:grid-cols-9 gap-2">
                  {AVATAR_PRESETS.map((preset) => {
                    const isActive = !previewPhoto && selectedIcon === preset.key;
                    return (
                      <button
                        key={preset.key}
                        type="button"
                        onClick={() => handleSelectPreset(preset.key)}
                        title={preset.label}
                        className={`h-10 rounded-xl border flex items-center justify-center cursor-pointer transition-all ${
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

              <button type="submit" disabled={saving} className="fn-btn-primary w-full py-3 text-sm">
                <i className="fa-solid fa-floppy-disk" />
                {saving ? 'Guardando...' : 'Guardar Cambios de Perfil'}
              </button>
            </form>
          </div>

          {/* Firebase Account Metadata */}
          <div className="fn-card p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/12 text-sky-500 flex items-center justify-center text-base">
                <i className="fa-solid fa-id-card" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Detalles de la Cuenta</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Información real sincronizada con Firebase Authentication
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div
                className="rounded-xl p-3 border"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <span className="font-bold block mb-0.5" style={{ color: 'var(--text-muted)' }}>
                  Miembro desde
                </span>
                <span className="font-extrabold">{formatAuthDate(user?.metadata?.creationTime)}</span>
              </div>
              <div
                className="rounded-xl p-3 border"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <span className="font-bold block mb-0.5" style={{ color: 'var(--text-muted)' }}>
                  Último inicio de sesión
                </span>
                <span className="font-extrabold">{formatAuthDate(user?.metadata?.lastSignInTime)}</span>
              </div>
              <div
                className="rounded-xl p-3 border"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <span className="font-bold block mb-0.5" style={{ color: 'var(--text-muted)' }}>
                  Método de acceso
                </span>
                <span className="font-extrabold">{providerLabel}</span>
              </div>
              <div
                className="rounded-xl p-3 border flex items-center justify-between gap-2"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <div className="min-w-0">
                  <span className="font-bold block mb-0.5" style={{ color: 'var(--text-muted)' }}>
                    Firebase UID
                  </span>
                  <span className="font-mono font-bold block truncate">{uid || '—'}</span>
                </div>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  title="Copiar UID"
                  aria-label="Copiar Firebase UID"
                  className="fn-btn-secondary px-2.5 py-1.5 text-[11px] shrink-0"
                >
                  <i className="fa-solid fa-copy" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Security, Auto-lock, Login History & Danger Zone */}
        <div className="space-y-5">
          {/* Security & PWA */}
          <div className="fn-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-base">
                <i className="fa-solid fa-shield-halved" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Seguridad &amp; Acceso</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Protege tu app con PIN, huella y auto-bloqueo
                </p>
              </div>
            </div>

            {/* Compact PWA Status */}
            <div
              className="p-3.5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
            >
              <div className="flex items-center gap-3">
                <img
                  src="/assets/icons/icon-192x192.png"
                  alt="Finova Icon"
                  className="w-11 h-11 rounded-xl object-contain bg-black shrink-0 border border-emerald-500/30"
                />
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-bold m-0">Finova PWA</h4>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        isStandalone
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : 'bg-zinc-500/15 text-zinc-500'
                      }`}
                    >
                      {isStandalone ? 'Instalada' : 'Navegador'}
                    </span>
                    {swReady && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        {isOnline ? 'Offline listo' : 'Sin conexión'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                    {isStandalone
                      ? 'App instalada con motor offline activo.'
                      : 'Instálala en tu dispositivo para acceso rápido.'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {updateAvailable && (
                  <button
                    type="button"
                    onClick={applyUpdate}
                    className="fn-btn-primary px-3 py-1.5 text-xs"
                  >
                    <i className="fa-solid fa-rotate" /> Actualizar
                  </button>
                )}
                {!isStandalone && (
                  <button
                    type="button"
                    onClick={handleInstallPWA}
                    className="fn-btn-secondary px-3 py-1.5 text-xs"
                  >
                    <i className="fa-solid fa-download" /> Instalar
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCheckUpdate}
                  className="fn-btn-secondary px-2.5 py-1.5 text-xs"
                  title="Buscar actualizaciones"
                  aria-label="Buscar actualizaciones"
                >
                  <i className="fa-solid fa-arrows-rotate" />
                </button>
              </div>
            </div>

            {/* Exclusive Lock Selector (PIN or Biometric) */}
            <div
              className="p-3.5 rounded-2xl border space-y-3"
              style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm font-bold m-0">Bloqueo de Acceso</h4>
                  <span
                    className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      lockEnabled
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : 'bg-zinc-500/15 text-zinc-500'
                    }`}
                  >
                    {pinEnabled
                      ? 'PIN Activo'
                      : biometricEnabled
                        ? 'Huella Activa'
                        : 'Desactivado'}
                  </span>
                </div>
                {lockEnabled && (
                  <button
                    type="button"
                    onClick={handleDisableSecurityLock}
                    className="text-[11px] font-bold text-rose-500 hover:text-rose-600 cursor-pointer inline-flex items-center gap-1 bg-transparent border-0 p-1"
                  >
                    <i className="fa-solid fa-shield-halved" /> Desactivar
                  </button>
                )}
              </div>

              <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                Elige un único método para proteger este dispositivo: código PIN o huella digital.
              </p>

              <div
                className="rounded-xl p-2.5 border text-[11px] font-medium flex items-start gap-2"
                style={{
                  backgroundColor: 'var(--accent-brand-dim)',
                  borderColor: 'var(--accent-brand-ring)',
                  color: 'var(--brand-adaptive)',
                }}
              >
                <i className={`fa-solid ${getDeviceIcon(detectDeviceInfo().deviceType)} mt-0.5 shrink-0`} aria-hidden="true" />
                <span>
                  Ajuste independiente para <strong>{detectDeviceInfo().label}</strong>: puedes usar huella en tu teléfono y código PIN en tu PC sin que se reemplacen entre sí.
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* PIN Card */}
                <div
                  className="rounded-xl p-3 border flex flex-col gap-2.5 transition-all"
                  style={{
                    backgroundColor: pinEnabled ? 'rgba(16, 185, 129, 0.08)' : 'var(--bg-card)',
                    borderColor: pinEnabled ? 'rgba(16, 185, 129, 0.5)' : 'var(--border-glass)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 ${
                          pinEnabled
                            ? 'bg-emerald-500 text-white'
                            : 'bg-zinc-500/12 text-zinc-500 dark:text-zinc-300'
                        }`}
                      >
                        <i className="fa-solid fa-key" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold m-0">Código PIN</p>
                        <p className="text-[11px] m-0" style={{ color: 'var(--text-muted)' }}>
                          4 dígitos numéricos
                        </p>
                      </div>
                    </div>
                    {pinEnabled && (
                      <i className="fa-solid fa-circle-check text-emerald-500 text-sm shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChangingPin(pinEnabled);
                      setPinModalOpen(true);
                    }}
                    className={`${pinEnabled ? 'fn-btn-secondary' : 'fn-btn-primary'} w-full py-2 text-xs`}
                  >
                    <i className={`fa-solid ${pinEnabled ? 'fa-pen' : 'fa-lock'}`} aria-hidden="true" />
                    {pinEnabled
                      ? 'Cambiar PIN'
                      : biometricEnabled
                        ? 'Usar solo PIN'
                        : 'Activar PIN'}
                  </button>
                </div>

                {/* Biometric Card */}
                <div
                  className="rounded-xl p-3 border flex flex-col gap-2.5 transition-all"
                  style={{
                    backgroundColor: biometricEnabled
                      ? 'rgba(16, 185, 129, 0.08)'
                      : 'var(--bg-card)',
                    borderColor: biometricEnabled
                      ? 'rgba(16, 185, 129, 0.5)'
                      : 'var(--border-glass)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm shrink-0 ${
                          biometricEnabled
                            ? 'bg-emerald-500 text-white'
                            : 'bg-zinc-500/12 text-zinc-500 dark:text-zinc-300'
                        }`}
                      >
                        <i className="fa-solid fa-fingerprint" aria-hidden="true" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold m-0">Huella Digital</p>
                        <p className="text-[11px] m-0" style={{ color: 'var(--text-muted)' }}>
                          Biometría WebAuthn
                        </p>
                      </div>
                    </div>
                    {biometricEnabled && (
                      <i className="fa-solid fa-circle-check text-emerald-500 text-sm shrink-0" aria-hidden="true" />
                    )}
                  </div>
                  {bioAvailability.checked && !bioAvailability.available && (
                    <p className="text-[11px] m-0 text-amber-600 dark:text-amber-400 leading-snug">
                      {bioAvailability.reason}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleSetupBiometric}
                    disabled={settingUpBio || (bioAvailability.checked && !bioAvailability.available)}
                    className={`${
                      biometricEnabled ? 'fn-btn-secondary' : 'fn-btn-primary'
                    } w-full py-2 text-xs disabled:opacity-55 disabled:cursor-not-allowed mt-auto`}
                  >
                    <i className="fa-solid fa-fingerprint" aria-hidden="true" />
                    {settingUpBio
                      ? 'Verificando...'
                      : biometricEnabled
                        ? 'Reconfigurar'
                        : pinEnabled
                          ? 'Usar solo Huella'
                          : 'Activar Huella'}
                  </button>
                </div>
              </div>

              {/* Auto-lock timer */}
              {lockEnabled && (
                <div className="pt-3 border-t" style={{ borderColor: 'var(--border-glass)' }}>
                  <label
                    htmlFor="profile-lock-timeout"
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <i className="fa-solid fa-stopwatch mr-1.5" /> Tiempo de Auto-bloqueo
                  </label>
                  <select
                    id="profile-lock-timeout"
                    value={lockTimeoutSec}
                    onChange={(e) => handleTimeoutChange(Number(e.target.value))}
                    className="fn-select"
                  >
                    {LOCK_TIMEOUT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label} — {opt.description}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Password Management */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-glass)' }}>
              <div>
                <h4 className="text-sm font-bold m-0">Contraseña</h4>
                <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {usesPassword
                    ? 'Cámbiala directamente o recibe un enlace por correo.'
                    : 'Tu acceso se gestiona con Google; también puedes enviar un enlace de correo.'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {usesPassword && (
                  <button
                    type="button"
                    onClick={() => setPwdModalOpen(true)}
                    className="fn-btn-primary px-3 py-2 text-xs"
                  >
                    <i className="fa-solid fa-key" /> Cambiar
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSendResetEmail}
                  className="fn-btn-secondary px-3 py-2 text-xs"
                >
                  <i className="fa-solid fa-envelope-open-text" /> Enlace
                </button>
              </div>
            </div>
          </div>

          {/* Recent Login History */}
          <div className="fn-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-base">
                <i className="fa-solid fa-clock-rotate-left" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Actividad Reciente</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Últimos accesos registrados en tu cuenta
                </p>
              </div>
            </div>

            {loginHistory.length === 0 ? (
              <p className="text-xs m-0 py-3 text-center" style={{ color: 'var(--text-muted)' }}>
                Los próximos inicios de sesión quedarán registrados aquí con fecha y dispositivo.
              </p>
            ) : (
              <div className="space-y-2 max-h-[240px] overflow-y-auto pr-1">
                {loginHistory.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs"
                    style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                        <i className={`fa-solid ${getDeviceIcon(item.deviceType)}`} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold m-0 truncate">{item.label || 'Dispositivo Web'}</p>
                        <p className="text-[11px] m-0" style={{ color: 'var(--text-muted)' }}>
                          {item.method || 'Acceso'} · {formatAuthDate(item.at)}
                        </p>
                      </div>
                    </div>
                    {idx === 0 && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                        Reciente
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Session & Danger Zone */}
          <div className="fn-card p-5 sm:p-6 space-y-4 border-rose-500/25">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/12 text-rose-500 flex items-center justify-center text-base">
                <i className="fa-solid fa-triangle-exclamation" />
              </div>
              <div>
                <h3 className="text-base font-extrabold m-0">Sesión &amp; Zona de Peligro</h3>
                <p className="text-xs m-0" style={{ color: 'var(--text-muted)' }}>
                  Exporta tus datos antes de cerrar o eliminar tu cuenta
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportBackup}
                disabled={exportingBackup}
                className="fn-btn-secondary px-3.5 py-2 text-xs"
              >
                <i className="fa-solid fa-download" />
                {exportingBackup ? 'Exportando...' : 'Exportar Respaldo (JSON)'}
              </button>

              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-zinc-800 hover:bg-zinc-900 dark:bg-zinc-700 dark:hover:bg-zinc-600 cursor-pointer inline-flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-right-from-bracket" /> Cerrar Sesión
              </button>

              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setDeletePassword('');
                  setDeleteModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer inline-flex items-center gap-1.5 transition"
              >
                <i className="fa-solid fa-user-xmark" /> Eliminar Cuenta
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* PIN Setup Modal */}
      <PinSetupModal
        open={pinModalOpen}
        isChange={isChangingPin}
        onClose={() => setPinModalOpen(false)}
      />

      {/* In-App Password Change Modal */}
      <AccessibleModal
        open={pwdModalOpen}
        onClose={() => setPwdModalOpen(false)}
        titleId="change-pwd-title"
        maxWidth="max-w-[440px]"
      >
        <ModalHeader
          titleId="change-pwd-title"
          title="Cambiar Contraseña"
          subtitle="Requiere confirmar tu contraseña actual"
          icon="fa-solid fa-key"
          iconGradient="linear-gradient(135deg, #10b981, #059669)"
          onClose={() => setPwdModalOpen(false)}
        />
        <form onSubmit={handleChangePasswordSubmit} className="p-5 sm:p-6 space-y-4">
          <div>
            <label
              htmlFor="pwd-current"
              className="text-xs font-bold block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Contraseña Actual
            </label>
            <input
              id="pwd-current"
              type="password"
              required
              autoComplete="current-password"
              value={currentPwd}
              onChange={(e) => setCurrentPwd(e.target.value)}
              className="fn-input"
            />
          </div>
          <div>
            <label
              htmlFor="pwd-new"
              className="text-xs font-bold block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Nueva Contraseña (mínimo 6 caracteres)
            </label>
            <input
              id="pwd-new"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={newPwd}
              onChange={(e) => setNewPwd(e.target.value)}
              className="fn-input"
            />
          </div>
          <div>
            <label
              htmlFor="pwd-confirm"
              className="text-xs font-bold block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Confirmar Nueva Contraseña
            </label>
            <input
              id="pwd-confirm"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPwd}
              onChange={(e) => setConfirmPwd(e.target.value)}
              className="fn-input"
            />
          </div>
          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setPwdModalOpen(false)}
              className="fn-btn-secondary flex-1 py-2.5 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={changingPwd}
              className="fn-btn-primary flex-1 py-2.5 text-sm"
            >
              {changingPwd ? 'Actualizando...' : 'Guardar'}
            </button>
          </div>
        </form>
      </AccessibleModal>

      {/* Delete Account Modal */}
      <AccessibleModal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        titleId="delete-account-title"
        maxWidth="max-w-[460px]"
      >
        <ModalHeader
          titleId="delete-account-title"
          title="Eliminar Cuenta Definitivamente"
          subtitle="Esta acción es irreversible"
          icon="fa-solid fa-user-xmark"
          iconGradient="linear-gradient(135deg, #f43f5e, #be123c)"
          onClose={() => setDeleteModalOpen(false)}
        />
        <form onSubmit={handleDeleteAccountSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="p-3.5 rounded-2xl border bg-rose-500/10 border-rose-500/30 text-xs text-rose-700 dark:text-rose-300 leading-relaxed">
            Se eliminarán de forma permanente tu cuenta de Firebase y todos tus fondos,
            transacciones, presupuestos, metas de ahorro, deudas y préstamos. Te recomendamos
            descargar un respaldo JSON antes de continuar.
          </div>

          <button
            type="button"
            onClick={handleExportBackup}
            disabled={exportingBackup}
            className="fn-btn-secondary w-full py-2.5 text-xs"
          >
            <i className="fa-solid fa-download" />
            {exportingBackup ? 'Generando respaldo...' : 'Descargar Respaldo JSON Primero'}
          </button>

          {usesPassword && (
            <div>
              <label
                htmlFor="delete-pwd"
                className="text-xs font-bold block mb-1.5"
                style={{ color: 'var(--text-muted)' }}
              >
                Tu Contraseña Actual
              </label>
              <input
                id="delete-pwd"
                type="password"
                required
                autoComplete="current-password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="fn-input"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="delete-confirm-text"
              className="text-xs font-bold block mb-1.5"
              style={{ color: 'var(--text-muted)' }}
            >
              Escribe <strong>ELIMINAR</strong> para confirmar
            </label>
            <input
              id="delete-confirm-text"
              type="text"
              required
              placeholder="ELIMINAR"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              className="fn-input uppercase"
            />
          </div>

          <div className="flex gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setDeleteModalOpen(false)}
              className="fn-btn-secondary flex-1 py-2.5 text-sm"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'ELIMINAR'}
              className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition"
            >
              {deletingAccount ? 'Eliminando...' : 'Eliminar Cuenta'}
            </button>
          </div>
        </form>
      </AccessibleModal>
    </div>
  );
}

export default function ProfileView() {
  const { user, avatarIcon, profileData, loginHistory } = useAuth();
  return (
    <ProfileContent
      key={user?.uid || 'anon'}
      user={user}
      avatarIcon={avatarIcon}
      profileData={profileData}
      loginHistory={loginHistory}
    />
  );
}
