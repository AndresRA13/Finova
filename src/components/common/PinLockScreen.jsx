import React, { useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useFinova } from '../../context/FinovaContext';
import { useAuth } from '../../context/AuthContext';
import { useConfirm } from '../../context/ConfirmContext';
import { FinovaLogo } from './FinovaLogo';

function PinLockOverlay({ pinCode, onUnlock, onForgot }) {
  const [entered, setEntered] = useState('');
  const [shaking, setShaking] = useState(false);

  const handleKeyPress = useCallback(
    (key) => {
      if (shaking) return;
      if (key === 'backspace') {
        setEntered((prev) => prev.slice(0, -1));
        return;
      }
      if (key >= '0' && key <= '9') {
        setEntered((prev) => {
          if (prev.length >= 4) return prev;
          const next = prev + key;
          if (next.length === 4) {
            setTimeout(() => {
              if (next === pinCode) {
                setEntered('');
                onUnlock();
              } else {
                setShaking(true);
                setTimeout(() => {
                  setShaking(false);
                  setEntered('');
                }, 480);
              }
            }, 130);
          }
          return next;
        });
      }
    },
    [pinCode, shaking, onUnlock]
  );

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleKeyPress('backspace');
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [handleKeyPress]);

  return createPortal(
    <div
      className="fixed inset-0 z-[9500] flex items-center justify-center p-4 bg-[#050807]/95 backdrop-blur-xl text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Pantalla de bloqueo por PIN"
    >
      <div className="w-full max-w-[360px] rounded-[28px] bg-[#101413] border border-white/12 p-6 sm:p-8 shadow-2xl text-center">
        <div className="flex flex-col items-center mb-6">
          <FinovaLogo size={64} className="mb-3" />
          <h2 className="text-xl font-extrabold text-white! m-0">Finova Protegido</h2>
          <p className="text-xs text-zinc-400 mt-1 m-0">
            Ingresa tu PIN de 4 dígitos para acceder
          </p>
        </div>

        <div
          className={`flex items-center justify-center gap-4 mb-7 ${shaking ? 'fn-shake' : ''}`}
          aria-live="polite"
        >
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                idx < entered.length
                  ? 'bg-emerald-500 border-emerald-400 scale-110 shadow-[0_0_12px_rgba(16,185,129,0.6)]'
                  : 'border-zinc-600 bg-transparent'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 max-w-[260px] mx-auto mb-6">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeyPress(digit)}
              className="h-14 rounded-2xl bg-white/8 hover:bg-emerald-600 active:scale-95 text-white text-xl font-bold transition-all cursor-pointer border border-white/10"
            >
              {digit}
            </button>
          ))}
          <div />
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="h-14 rounded-2xl bg-white/8 hover:bg-emerald-600 active:scale-95 text-white text-xl font-bold transition-all cursor-pointer border border-white/10"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('backspace')}
            aria-label="Borrar dígito"
            className="h-14 rounded-2xl bg-white/5 hover:bg-red-500/20 text-zinc-300 hover:text-red-300 text-lg flex items-center justify-center transition-all cursor-pointer border border-white/8"
          >
            <i className="fa-solid fa-delete-left" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onForgot}
          className="text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition-colors cursor-pointer bg-transparent border-none p-2 inline-flex items-center gap-2"
        >
          <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
          ¿Olvidaste tu PIN? Cerrar Sesión
        </button>
      </div>
    </div>,
    document.body
  );
}

function BiometricLockOverlay({ onVerify, onUnlock, onForgot }) {
  const [verifying, setVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [shaking, setShaking] = useState(false);
  const inFlightRef = useRef(false);

  const triggerVerify = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setVerifying(true);
    setErrorMsg('');

    const res = await onVerify();
    inFlightRef.current = false;
    setVerifying(false);

    if (res.success) {
      onUnlock();
      return;
    }

    setErrorMsg(res.error || 'No se pudo verificar tu huella digital.');
    if (!res.cancelled) {
      setShaking(true);
      setTimeout(() => setShaking(false), 480);
    }
  }, [onVerify, onUnlock]);

  // Attempt one automatic prompt when the lock screen appears; fallback cleanly to tap if OS blocks auto prompt
  useEffect(() => {
    const timer = setTimeout(() => {
      triggerVerify();
    }, 240);
    return () => clearTimeout(timer);
  }, [triggerVerify]);

  return createPortal(
    <div
      className="fixed inset-0 z-[9500] flex items-center justify-center p-4 bg-[#050807]/95 backdrop-blur-xl text-white"
      role="dialog"
      aria-modal="true"
      aria-label="Pantalla de bloqueo por huella digital"
    >
      <div className="w-full max-w-[360px] rounded-[28px] bg-[#101413] border border-white/12 p-6 sm:p-8 shadow-2xl text-center">
        <div className="flex flex-col items-center mb-6">
          <FinovaLogo size={64} className="mb-3" />
          <h2 className="text-xl font-extrabold text-white! m-0">Finova Protegido</h2>
          <p className="text-xs text-zinc-400 mt-1 m-0">
            Desbloquea con la huella digital de tu dispositivo
          </p>
        </div>

        <div className="flex flex-col items-center my-6">
          <button
            type="button"
            onClick={triggerVerify}
            disabled={verifying}
            aria-label="Verificar con huella digital"
            className={`relative w-28 h-28 rounded-full flex items-center justify-center border transition-all cursor-pointer active:scale-95 ${
              shaking ? 'fn-shake' : ''
            } ${
              verifying
                ? 'bg-emerald-500/20 border-emerald-400 shadow-[0_0_32px_rgba(16,185,129,0.45)]'
                : 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/40 shadow-[0_0_24px_rgba(16,185,129,0.22)]'
            }`}
          >
            {verifying && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full border-2 border-emerald-400/50 fn-pulse-ring"
              />
            )}
            <i
              className={`fa-solid fa-fingerprint text-5xl transition-transform ${
                verifying ? 'text-emerald-300 scale-110' : 'text-emerald-400'
              }`}
              aria-hidden="true"
            />
          </button>

          <p
            aria-live="polite"
            className={`text-xs font-medium mt-4 mb-0 min-h-[32px] flex items-center justify-center px-2 ${
              errorMsg ? 'text-amber-300' : 'text-zinc-400'
            }`}
          >
            {verifying
              ? 'Esperando verificación del sensor biométrico...'
              : errorMsg || 'Toca el sensor para verificar tu identidad'}
          </p>
        </div>

        <button
          type="button"
          onClick={triggerVerify}
          disabled={verifying}
          className="fn-btn-primary w-full py-3 text-sm mb-4 inline-flex items-center justify-center gap-2"
        >
          <i className="fa-solid fa-fingerprint" aria-hidden="true" />
          {verifying ? 'Verificando...' : 'Desbloquear con Huella'}
        </button>

        <button
          type="button"
          onClick={onForgot}
          className="text-xs font-semibold text-zinc-400 hover:text-emerald-400 transition-colors cursor-pointer bg-transparent border-none p-2 inline-flex items-center gap-2"
        >
          <i className="fa-solid fa-right-from-bracket" aria-hidden="true" />
          ¿Problemas con tu huella? Cerrar Sesión
        </button>
      </div>
    </div>,
    document.body
  );
}

export default function PinLockScreen() {
  const {
    isAppLocked,
    lockMethod,
    pinCode,
    biometricCredId,
    unlockApp,
    verifyBiometricUnlock,
    disableSecurityLock,
  } = useFinova();
  const { logout } = useAuth();
  const { confirm } = useConfirm();

  const handleForgotLock = async () => {
    const isBio = lockMethod === 'biometric';
    const ok = await confirm({
      title: isBio ? '¿Problemas para desbloquear?' : '¿Olvidaste tu PIN?',
      text: 'Por seguridad, debes cerrar sesión e ingresar nuevamente con tu cuenta de Firebase para restablecer el acceso.',
      icon: 'warning',
      confirmText: 'Cerrar Sesión',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (ok) {
      await disableSecurityLock();
      await logout();
    }
  };

  if (!isAppLocked) return null;

  if (lockMethod === 'biometric' && biometricCredId) {
    return (
      <BiometricLockOverlay
        key={`bio-${biometricCredId}`}
        onVerify={verifyBiometricUnlock}
        onUnlock={unlockApp}
        onForgot={handleForgotLock}
      />
    );
  }

  if (lockMethod === 'pin' && pinCode) {
    return (
      <PinLockOverlay
        key={`pin-${pinCode}`}
        pinCode={pinCode}
        onUnlock={unlockApp}
        onForgot={handleForgotLock}
      />
    );
  }

  return null;
}
