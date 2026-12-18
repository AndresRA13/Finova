import React, { useState, useEffect, useCallback } from 'react';
import AccessibleModal, { ModalHeader } from './AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';

function PinSetupContent({ isChange, onClose }) {
  const { setupPin, biometricEnabled } = useFinova();
  const { showAlert } = useConfirm();

  const [step, setStep] = useState(1);
  const [entered, setEntered] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [instruction, setInstruction] = useState('Ingresa un nuevo PIN de 4 dígitos');
  const [shaking, setShaking] = useState(false);

  const handleKeyPress = useCallback(
    (key) => {
      if (shaking) return;
      if (key === 'clear') {
        setEntered('');
        return;
      }
      if (key === 'backspace') {
        setEntered((prev) => prev.slice(0, -1));
        return;
      }
      if (key >= '0' && key <= '9') {
        setEntered((prev) => {
          if (prev.length >= 4) return prev;
          const next = prev + key;
          if (next.length === 4) {
            setTimeout(async () => {
              if (step === 1) {
                setFirstPin(next);
                setEntered('');
                setStep(2);
                setInstruction('Confirma tu nuevo PIN de 4 dígitos');
              } else if (next === firstPin) {
                await setupPin(next);
                onClose();
                await showAlert({
                  title: '¡PIN Configurado!',
                  text: biometricEnabled
                    ? 'Tu aplicación ahora se desbloqueará únicamente con tu código PIN. La huella digital anterior fue desactivada.'
                    : 'Tu aplicación ahora está protegida con PIN de seguridad.',
                  icon: 'success',
                  confirmText: 'Entendido',
                });
              } else {
                setShaking(true);
                setTimeout(() => {
                  setShaking(false);
                  setEntered('');
                  setStep(1);
                  setFirstPin('');
                  setInstruction('Los PIN no coinciden. Inténtalo de nuevo');
                }, 480);
              }
            }, 140);
          }
          return next;
        });
      }
    },
    [step, firstPin, shaking, setupPin, biometricEnabled, onClose, showAlert]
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

  return (
    <>
      <ModalHeader
        titleId="pin-setup-title"
        title={isChange ? 'Cambiar PIN de Seguridad' : 'Configurar PIN de Seguridad'}
        subtitle="Protege tu sesión al abrir la aplicación"
        icon={isChange ? 'fa-pen' : 'fa-shield-halved'}
        iconGradient="linear-gradient(135deg, #10b981, #059669)"
        onClose={onClose}
      />

      <div className="p-6 text-center">
        {biometricEnabled && !isChange && (
          <div className="mb-4 rounded-xl p-2.5 border text-[11px] font-medium flex items-start gap-2 text-left bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-300">
            <i className="fa-solid fa-circle-info mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Al guardar este PIN, se desactivará el desbloqueo por huella digital y solo se pedirá el código.
            </span>
          </div>
        )}
        <p className="text-sm font-semibold mb-5" style={{ color: 'var(--text-muted)' }}>
          {instruction}
        </p>

        <div className={`flex items-center justify-center gap-4 mb-6 ${shaking ? 'fn-shake' : ''}`}>
          {[0, 1, 2, 3].map((idx) => (
            <span
              key={idx}
              className="w-4 h-4 rounded-full border-2 transition-all duration-150"
              style={{
                backgroundColor: idx < entered.length ? 'var(--accent-brand)' : 'transparent',
                borderColor: idx < entered.length ? 'var(--accent-brand)' : 'var(--border-control)',
                transform: idx < entered.length ? 'scale(1.18)' : 'scale(1)',
                boxShadow: idx < entered.length ? '0 0 12px var(--accent-brand-ring)' : 'none',
              }}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-2.5 max-w-[250px] mx-auto mb-5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeyPress(digit)}
              className="h-12 rounded-2xl border font-bold text-lg cursor-pointer transition-all hover:border-[var(--accent-brand)] hover:bg-[var(--accent-brand-dim)] active:scale-95"
              style={{
                backgroundColor: 'var(--input-bg)',
                borderColor: 'var(--border-glass)',
                color: 'var(--text-main)',
              }}
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKeyPress('clear')}
            title="Limpiar"
            aria-label="Limpiar PIN"
            className="h-12 rounded-2xl border text-sm flex items-center justify-center cursor-pointer hover:bg-red-500/10 hover:text-red-500"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
              color: 'var(--text-muted)',
            }}
          >
            <i className="fa-solid fa-trash-can" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('0')}
            className="h-12 rounded-2xl border font-bold text-lg cursor-pointer transition-all hover:border-[var(--accent-brand)] hover:bg-[var(--accent-brand-dim)] active:scale-95"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
              color: 'var(--text-main)',
            }}
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleKeyPress('backspace')}
            title="Borrar"
            aria-label="Borrar último dígito"
            className="h-12 rounded-2xl border text-sm flex items-center justify-center cursor-pointer hover:bg-[var(--hover-bg)]"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
              color: 'var(--text-muted)',
            }}
          >
            <i className="fa-solid fa-delete-left" aria-hidden="true" />
          </button>
        </div>

        <button type="button" onClick={onClose} className="fn-btn-secondary w-full py-2.5 text-sm">
          Cancelar
        </button>
      </div>
    </>
  );
}

export default function PinSetupModal({ open, isChange = false, onClose }) {
  return (
    <AccessibleModal
      open={open}
      onClose={onClose}
      titleId="pin-setup-title"
      maxWidth="max-w-[380px]"
      zIndex="z-[2600]"
    >
      {open && (
        <PinSetupContent
          key={isChange ? 'change' : 'setup'}
          isChange={isChange}
          onClose={onClose}
        />
      )}
    </AccessibleModal>
  );
}
