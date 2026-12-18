import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolverRef = useRef(null);
  const confirmBtnRef = useRef(null);

  const openDialog = useCallback((options) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setDialog({
        title: options.title || '',
        text: options.text || '',
        icon: options.icon || 'info',
        showCancel: Boolean(options.showCancel),
        confirmText: options.confirmText || 'Aceptar',
        cancelText: options.cancelText || 'Cancelar',
        danger: Boolean(options.danger),
      });
    });
  }, []);

  const showAlert = useCallback(
    (options) => openDialog({ ...options, showCancel: false }),
    [openDialog]
  );

  const confirm = useCallback(
    (options) => openDialog({ ...options, showCancel: true }),
    [openDialog]
  );

  const handleClose = useCallback((confirmed) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(confirmed);
  }, []);

  useEffect(() => {
    if (!dialog) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = setTimeout(() => {
      confirmBtnRef.current?.focus();
    }, 10);

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleClose(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [dialog, handleClose]);

  const iconConfig = {
    success: {
      icon: 'fa-circle-check',
      bg: 'linear-gradient(135deg, #10b981, #059669)',
      ring: 'rgba(16, 185, 129, 0.25)',
    },
    error: {
      icon: 'fa-circle-xmark',
      bg: 'linear-gradient(135deg, #f43f5e, #dc2626)',
      ring: 'rgba(220, 38, 38, 0.25)',
    },
    warning: {
      icon: 'fa-triangle-exclamation',
      bg: 'linear-gradient(135deg, #f59e0b, #d97706)',
      ring: 'rgba(217, 119, 6, 0.25)',
    },
    question: {
      icon: 'fa-circle-question',
      bg: 'linear-gradient(135deg, #10b981, #0d9488)',
      ring: 'rgba(13, 148, 136, 0.25)',
    },
    info: {
      icon: 'fa-circle-info',
      bg: 'linear-gradient(135deg, #0ea5e9, #059669)',
      ring: 'rgba(14, 165, 233, 0.25)',
    },
  };

  const activeIcon = dialog ? iconConfig[dialog.icon] || iconConfig.info : iconConfig.info;

  return (
    <ConfirmContext.Provider value={{ showAlert, confirm }}>
      {children}
      {dialog &&
        createPortal(
          <div
            className="fixed inset-0 z-[3500] flex items-center justify-center p-4"
            style={{ backgroundColor: 'var(--overlay-bg)', backdropFilter: 'blur(8px)' }}
            onClick={() => handleClose(false)}
          >
            <div
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="fn-confirm-title"
              aria-describedby={dialog.text ? 'fn-confirm-desc' : undefined}
              className="w-full max-w-[400px] rounded-[26px] p-6 sm:p-7 shadow-[0_28px_72px_rgba(0,0,0,0.42)] border animate-modalIn text-center relative overflow-hidden"
              style={{
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-glass)',
                color: 'var(--text-main)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center text-2xl text-white"
                style={{
                  background: activeIcon.bg,
                  boxShadow: `0 12px 26px -6px ${activeIcon.ring}`,
                }}
                aria-hidden="true"
              >
                <i className={`fa-solid ${activeIcon.icon}`} />
              </div>
              {dialog.title && (
                <h3
                  id="fn-confirm-title"
                  className="text-lg font-extrabold mb-2"
                  style={{ color: 'var(--text-main)' }}
                >
                  {dialog.title}
                </h3>
              )}
              {dialog.text && (
                <p
                  id="fn-confirm-desc"
                  className="text-sm mb-6 leading-relaxed"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {dialog.text}
                </p>
              )}
              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-center gap-2.5 sm:gap-3">
                {dialog.showCancel && (
                  <button
                    type="button"
                    onClick={() => handleClose(false)}
                    className="fn-btn-secondary px-5 py-2.5 min-h-[44px] text-sm flex-1"
                  >
                    {dialog.cancelText}
                  </button>
                )}
                <button
                  ref={confirmBtnRef}
                  type="button"
                  onClick={() => handleClose(true)}
                  className="px-6 py-2.5 min-h-[44px] rounded-xl font-bold text-sm text-white cursor-pointer transition-all hover:opacity-95 flex-1 shadow-sm"
                  style={{
                    background: dialog.danger
                      ? 'linear-gradient(135deg, #f43f5e, #dc2626)'
                      : 'linear-gradient(135deg, #10b981, #059669)',
                  }}
                >
                  {dialog.confirmText}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </ConfirmContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm must be used within a ConfirmProvider');
  return ctx;
}
