import React, { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { usePWA } from '../context/PWAContext';
import { useConfirm } from '../context/ConfirmContext';
import { FinovaLogo } from '../components/common/FinovaLogo';
import FinovaLoader from '../components/common/FinovaLoader';

export default function LoginPage() {
  const { user, loading, login, register, loginWithGoogle, resetPassword } = useAuth();
  const { canInstallPWA, isIOS, isStandalone, triggerInstallPWA } = usePWA();
  const { showAlert } = useConfirm();

  const [view, setView] = useState('login'); // 'login' | 'register' | 'forgot'
  const [submitting, setSubmitting] = useState(false);

  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  const [forgotEmail, setForgotEmail] = useState('');

  if (loading) {
    return <FinovaLoader text="Conectando con Finova..." />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const showInstallBtn = !isStandalone && (canInstallPWA || isIOS);

  const handleInstallClick = async () => {
    if (canInstallPWA) {
      await triggerInstallPWA();
      return;
    }
    await showAlert({
      icon: 'info',
      title: 'Instalar Finova en iPhone / iPad',
      text: 'En Safari, toca el botón "Compartir" (cuadro con flecha hacia arriba) y selecciona "Agregar a la pantalla de inicio".',
      confirmText: 'Entendido',
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await login(loginEmail.trim(), loginPassword);
    if (!res.success) {
      await showAlert({
        icon: 'error',
        title: 'Error de autenticación',
        text: res.error,
      });
      setSubmitting(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await register(regName, regEmail.trim(), regPassword);
    if (res.success) {
      await showAlert({
        icon: 'success',
        title: 'Cuenta Creada',
        text: 'Te has registrado exitosamente en Finova.',
      });
    } else {
      await showAlert({
        icon: 'error',
        title: 'Error al registrarse',
        text: res.error,
      });
      setSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    const res = await loginWithGoogle();
    if (!res.success && !res.cancelled) {
      await showAlert({
        icon: 'error',
        title: 'Inicio de Sesión con Google',
        text: res.error,
      });
    }
    setSubmitting(false);
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await resetPassword(forgotEmail.trim());
    setSubmitting(false);
    if (res.success) {
      await showAlert({
        icon: 'success',
        title: 'Enlace Enviado',
        text: 'Revisa tu correo electrónico para restablecer tu contraseña.',
      });
      setView('login');
    } else {
      await showAlert({
        icon: 'error',
        title: 'Error',
        text: res.error,
      });
    }
  };

  return (
    <div className="flex min-h-dvh w-full bg-black">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden lg:flex flex-[1.1] bg-black flex-col justify-between p-12 xl:p-14 relative overflow-hidden text-white">
        <div
          className="absolute -top-28 -right-28 w-[420px] h-[420px] pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(16,185,129,0.24) 0%, transparent 70%)',
          }}
        />
        <div
          className="absolute -bottom-36 -left-24 w-[380px] h-[380px] pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(5,150,105,0.16) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-3.5">
          <FinovaLogo size={46} />
          <span className="text-[22px] font-extrabold tracking-tight text-white">Finova</span>
        </div>

        <div className="relative z-10 text-white max-w-[520px]">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 border border-emerald-500/60 bg-emerald-500/15 rounded-full text-[11px] font-bold text-white uppercase tracking-wider mb-5">
            <i className="fa-solid fa-chart-line text-emerald-400" aria-hidden="true" />
            Gestión Financiera Inteligente
          </div>
          <h1 className="text-5xl font-extrabold mb-4 leading-[1.08] text-white! tracking-tight">
            Finova
          </h1>
          <p className="text-base font-normal leading-relaxed text-zinc-300">
            Control total de tus fondos, ingresos, gastos, presupuestos mensuales, metas de ahorro,
            deudas y préstamos personales en tiempo real.
          </p>
        </div>

        <div className="relative z-10 text-xs text-zinc-400">
          Fondos · Presupuestos · Ahorros · Deudas &amp; Préstamos
        </div>
      </div>

      {/* Right Forms Panel */}
      <main className="w-full lg:max-w-[500px] bg-white text-[#0a0a0a] flex flex-col justify-center px-5 py-8 sm:px-11 lg:border-l lg:border-gray-200 relative z-10 min-h-dvh">
        {/* Compact Brand Bar for Mobile & Tablet */}
        <div className="flex lg:hidden items-center justify-between mb-6 pb-4 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <FinovaLogo size={40} rounded="rounded-xl" />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-[#0a0a0a] block leading-none">
                Finova
              </span>
              <span className="text-[11px] font-semibold text-gray-600">
                Finanzas Inteligentes
              </span>
            </div>
          </div>
          {showInstallBtn && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="inline-flex items-center gap-2 bg-[#0a0a0a] text-white px-3.5 py-2 rounded-full text-xs font-bold cursor-pointer hover:bg-emerald-700 transition"
            >
              <i className="fa-solid fa-download" aria-hidden="true" /> Instalar
            </button>
          )}
        </div>

        <div className="w-full max-w-md mx-auto">
          {/* Tabs when on login/register */}
          {view !== 'forgot' && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-gray-100 mb-6">
              <button
                type="button"
                onClick={() => setView('login')}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  view === 'login'
                    ? 'bg-white text-[#0a0a0a] shadow-sm'
                    : 'text-gray-500 hover:text-[#0a0a0a]'
                }`}
              >
                Iniciar Sesión
              </button>
              <button
                type="button"
                onClick={() => setView('register')}
                className={`py-2.5 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  view === 'register'
                    ? 'bg-white text-[#0a0a0a] shadow-sm'
                    : 'text-gray-500 hover:text-[#0a0a0a]'
                }`}
              >
                Registrarse
              </button>
            </div>
          )}

          {/* LOGIN VIEW */}
          {view === 'login' && (
            <div className="animate-fadeIn">
              <div className="mb-6 flex justify-between items-start gap-3">
                <div>
                  <h2 className="text-[26px] font-extrabold mb-1 text-[#0a0a0a]!">
                    Bienvenido a Finova
                  </h2>
                  <p className="text-sm text-gray-600 m-0">
                    Ingresa tus datos para acceder a tu cuenta en Firebase.
                  </p>
                </div>
                {showInstallBtn && (
                  <button
                    type="button"
                    onClick={handleInstallClick}
                    className="hidden lg:inline-flex items-center gap-2 bg-[#0a0a0a] text-white px-3.5 py-2 rounded-full cursor-pointer text-xs font-bold shrink-0 hover:bg-emerald-700 transition"
                  >
                    <i className="fa-solid fa-download" aria-hidden="true" /> Instalar App
                  </button>
                )}
              </div>

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                  >
                    Correo Electrónico
                  </label>
                  <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15">
                    <i className="fa-regular fa-envelope text-gray-500" aria-hidden="true" />
                    <input
                      id="login-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      placeholder="tu@email.com"
                      className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                  >
                    Contraseña
                  </label>
                  <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15">
                    <i className="fa-solid fa-lock text-gray-500" aria-hidden="true" />
                    <input
                      id="login-password"
                      type={showLoginPass ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="••••••••"
                      className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="p-2 text-gray-500 hover:text-[#0a0a0a] cursor-pointer"
                    >
                      <i className={`fa-regular ${showLoginPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setView('forgot')}
                    className="text-xs text-[#047857] font-bold hover:underline cursor-pointer bg-transparent border-none p-1"
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="fn-btn-primary w-full h-12 text-[15px] rounded-xl"
                >
                  {submitting ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Ingresando...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-right-to-bracket" aria-hidden="true" /> Iniciar Sesión
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* REGISTER VIEW */}
          {view === 'register' && (
            <div className="animate-fadeIn">
              <div className="mb-6">
                <h2 className="text-[26px] font-extrabold mb-1 text-[#0a0a0a]!">
                  Crear Nueva Cuenta
                </h2>
                <p className="text-sm text-gray-600 m-0">
                  Sincroniza tus datos de forma segura en Firebase.
                </p>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label
                    htmlFor="reg-name"
                    className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                  >
                    Nombre de Usuario
                  </label>
                  <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15">
                    <i className="fa-regular fa-user text-gray-500" aria-hidden="true" />
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder="Nombre completo"
                      className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-email"
                    className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                  >
                    Correo Electrónico
                  </label>
                  <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15">
                    <i className="fa-regular fa-envelope text-gray-500" aria-hidden="true" />
                    <input
                      id="reg-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder="tu@email.com"
                      className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-password"
                    className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                  >
                    Contraseña (Mín. 6 Caracteres)
                  </label>
                  <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15">
                    <i className="fa-solid fa-key text-gray-500" aria-hidden="true" />
                    <input
                      id="reg-password"
                      type={showRegPass ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass((v) => !v)}
                      aria-label={showRegPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="p-2 text-gray-500 hover:text-[#0a0a0a] cursor-pointer"
                    >
                      <i className={`fa-regular ${showRegPass ? 'fa-eye-slash' : 'fa-eye'}`} />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="fn-btn-primary w-full h-12 text-[15px] rounded-xl"
                >
                  {submitting ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Creando...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-user-plus" aria-hidden="true" /> Crear Cuenta
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {/* FORGOT PASSWORD VIEW */}
          {view === 'forgot' && (
            <div className="animate-fadeIn">
              <div className="mb-6">
                <div className="w-[46px] h-[46px] bg-[#0a0a0a] rounded-xl flex items-center justify-center mb-4 text-white">
                  <i className="fa-solid fa-shield-halved text-xl" aria-hidden="true" />
                </div>
                <h2 className="text-[26px] font-extrabold mb-1 text-[#0a0a0a]!">
                  Restablecer Contraseña
                </h2>
                <p className="text-sm text-gray-600 m-0">
                  Enviaremos un enlace seguro a tu correo electrónico para restaurarla.
                </p>
              </div>

              <form onSubmit={handleForgot} className="space-y-4">
                <div>
                  <label
                    htmlFor="forgot-email"
                    className="text-[11px] font-bold text-gray-700 uppercase tracking-wider mb-1.5 block"
                  >
                    Correo Electrónico Registrado
                  </label>
                  <div className="flex items-center rounded-xl px-3.5 py-1 bg-gray-100 border border-gray-200 focus-within:border-[#059669] focus-within:ring-2 focus-within:ring-[#059669]/15">
                    <i className="fa-regular fa-envelope text-gray-500" aria-hidden="true" />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="tu@email.com"
                      className="text-sm border-none bg-transparent w-full text-[#0a0a0a] outline-none py-2.5 px-2.5 placeholder:text-gray-400"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="fn-btn-primary w-full h-12 text-[15px] rounded-xl"
                >
                  {submitting ? (
                    <>
                      <i className="fa-solid fa-spinner fa-spin" aria-hidden="true" /> Enviando...
                    </>
                  ) : (
                    <>
                      <i className="fa-solid fa-paper-plane" aria-hidden="true" /> Enviar Enlace
                    </>
                  )}
                </button>

                <div className="text-center mt-4">
                  <button
                    type="button"
                    onClick={() => setView('login')}
                    className="text-sm text-[#0a0a0a] font-semibold inline-flex items-center gap-2 cursor-pointer bg-transparent border-none p-2 hover:underline"
                  >
                    <i className="fa-solid fa-arrow-left" aria-hidden="true" /> Volver al Login
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Google Auth */}
          {view !== 'forgot' && (
            <>
              <div className="relative flex items-center justify-center my-6">
                <div className="border-t border-gray-200 w-full" />
                <span className="px-3 text-xs font-semibold text-gray-500 bg-white whitespace-nowrap">
                  O continúa con
                </span>
                <div className="border-t border-gray-200 w-full" />
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleLogin}
                className="w-full h-11 rounded-xl border border-gray-300 bg-white hover:bg-gray-50 text-[#0a0a0a] font-bold text-sm inline-flex items-center justify-center gap-2.5 cursor-pointer transition-colors"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                Continuar con Google
              </button>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

