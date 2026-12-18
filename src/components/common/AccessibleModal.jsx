import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function AccessibleModal({
  open,
  onClose,
  titleId,
  maxWidth = 'max-w-[540px]',
  children,
  zIndex = 'z-[2000]',
  transparentCard = false,
}) {
  const containerRef = useRef(null);
  const previousFocusRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    previousFocusRef.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = setTimeout(() => {
      const root = containerRef.current;
      if (!root) return;
      const focusable = root.querySelector(
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])'
      );
      if (focusable) {
        focusable.focus();
      } else {
        root.focus();
      }
    }, 10);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div
      className={`fixed inset-0 ${zIndex} flex items-end sm:items-center justify-center p-0 sm:p-4`}
      style={{ backgroundColor: 'var(--overlay-bg)', backdropFilter: 'blur(8px)' }}
      onClick={onClose}
    >
      <div
        ref={containerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} max-h-[92dvh] flex flex-col animate-modalIn outline-none ${
          transparentCard
            ? 'bg-transparent overflow-y-auto p-3 sm:p-0'
            : 'rounded-t-[28px] sm:rounded-[26px] border shadow-[0_28px_80px_rgba(0,0,0,0.42)] overflow-hidden'
        }`}
        style={
          transparentCard
            ? undefined
            : {
                backgroundColor: 'var(--bg-panel)',
                borderColor: 'var(--border-glass)',
              }
        }
      >
        {!transparentCard && (
          <div className="sm:hidden flex justify-center pt-2.5 pb-0.5 shrink-0">
            <span className="w-10 h-1 rounded-full bg-zinc-400/35" aria-hidden="true" />
          </div>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}

export function ModalHeader({
  titleId,
  title,
  subtitle,
  icon,
  iconGradient = 'linear-gradient(135deg, #10b981, #059669)',
  onClose,
}) {
  return (
    <div
      className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
      style={{
        backgroundColor: 'var(--input-bg)',
        borderColor: 'var(--border-glass)',
      }}
    >
      <div className="flex items-center gap-3 min-w-0">
        {icon && (
          <div
            className="w-10 h-10 rounded-2xl flex items-center justify-center text-white text-sm shrink-0 shadow-sm"
            style={{ background: iconGradient }}
          >
            <i className={`fa-solid ${icon}`} aria-hidden="true" />
          </div>
        )}
        <div className="min-w-0">
          <h3 id={titleId} className="text-base font-extrabold m-0 truncate">
            {title}
          </h3>
          {subtitle && (
            <p className="text-[11px] m-0 mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              {subtitle}
            </p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="Cerrar modal"
        className="w-9 h-9 rounded-full flex items-center justify-center border transition-colors hover:bg-[var(--hover-bg)] cursor-pointer shrink-0"
        style={{
          backgroundColor: 'var(--bg-panel)',
          borderColor: 'var(--border-glass)',
          color: 'var(--text-muted)',
        }}
      >
        <i className="fa-solid fa-xmark text-sm" aria-hidden="true" />
      </button>
    </div>
  );
}
