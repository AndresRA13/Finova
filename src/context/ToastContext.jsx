import React, { createContext, useContext, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast, removeToast }}>
      {children}
      {createPortal(
        <div
          aria-live="polite"
          className="fixed bottom-24 md:bottom-5 right-4 md:right-5 z-[3600] flex flex-col gap-2.5 pointer-events-none max-w-[calc(100vw-2rem)]"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              onClick={() => removeToast(toast.id)}
              className={`pointer-events-auto rounded-2xl px-4 py-3 text-sm font-semibold shadow-2xl flex items-center gap-3 min-w-[260px] cursor-pointer border transition-all animate-fadeIn ${
                toast.type === 'success'
                  ? 'border-emerald-500/40'
                  : toast.type === 'info'
                  ? 'border-teal-500/40'
                  : 'border-red-500/40'
              }`}
              style={{
                backgroundColor: 'var(--bg-panel)',
                color: 'var(--text-main)',
              }}
            >
              <i
                aria-hidden="true"
                className={`fa-solid text-base ${
                  toast.type === 'success'
                    ? 'fa-circle-check text-emerald-500'
                    : toast.type === 'info'
                    ? 'fa-circle-info text-teal-500'
                    : 'fa-circle-exclamation text-red-500'
                }`}
              />
              <span className="flex-1">{toast.message}</span>
            </div>
          ))}
        </div>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
}

