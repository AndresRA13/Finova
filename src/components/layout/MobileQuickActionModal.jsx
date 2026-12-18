import React from 'react';
import { useNavigate } from 'react-router-dom';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';

export default function MobileQuickActionModal({ open, onClose }) {
  const { openQuickModal, accounts } = useFinova();
  const { confirm } = useConfirm();
  const navigate = useNavigate();

  const handleAction = async (type) => {
    onClose();
    if (type === 'transfer' && accounts.length < 2) {
      const ok = await confirm({
        title: 'Se requieren al menos 2 fondos',
        text: 'Para realizar una transferencia necesitas tener creados al menos 2 fondos (ej. Nequi y Efectivo).',
        icon: 'info',
        confirmText: 'Crear Fondo',
        cancelText: 'Cancelar',
      });
      if (ok) {
        navigate('/accounts');
        openQuickModal('account');
      }
      return;
    }
    openQuickModal(type);
  };

  const actions = [
    {
      type: 'expense',
      title: 'Añadir Gasto',
      desc: 'Registra una salida de dinero',
      icon: 'fa-minus',
      gradient: 'linear-gradient(135deg, #f43f5e, #dc2626)',
    },
    {
      type: 'income',
      title: 'Añadir Ingreso',
      desc: 'Registra una entrada de dinero',
      icon: 'fa-plus',
      gradient: 'linear-gradient(135deg, #10b981, #059669)',
    },
    {
      type: 'budget',
      title: 'Nuevo Presupuesto',
      desc: 'Fija un límite por categoría',
      icon: 'fa-wallet',
      gradient: 'linear-gradient(135deg, #0d9488, #0f766e)',
    },
    {
      type: 'savings',
      title: 'Nueva Meta de Ahorro',
      desc: 'Crea una alcancía o proyecto',
      icon: 'fa-piggy-bank',
      gradient: 'linear-gradient(135deg, #ec4899, #d946ef)',
    },
    {
      type: 'transfer',
      title: 'Transferir entre Fondos',
      desc: 'Mueve saldo de un fondo a otro',
      icon: 'fa-arrow-right-arrow-left',
      gradient: 'linear-gradient(135deg, #8b5cf6, #6366f1)',
    },
    {
      type: 'debt',
      title: 'Nueva Deuda / Compromiso',
      desc: 'Registra un pasivo o saldo por cobrar',
      icon: 'fa-hand-holding-dollar',
      gradient: 'linear-gradient(135deg, #f97316, #ef4444)',
    },
    {
      type: 'loan',
      title: 'Nuevo Préstamo Personal',
      desc: 'Registra dinero prestado con interés mensual',
      icon: 'fa-file-invoice-dollar',
      gradient: 'linear-gradient(135deg, #059669, #064e3b)',
    },
  ];

  return (
    <AccessibleModal open={open} onClose={onClose} titleId="quick-action-title" maxWidth="max-w-[500px]">
      <ModalHeader
        titleId="quick-action-title"
        title="Acción Rápida"
        subtitle="Selecciona qué registro deseas crear"
        icon="fa-bolt"
        iconGradient="linear-gradient(135deg, #10b981, #059669)"
        onClose={onClose}
      />

      <div className="p-4 space-y-2.5 overflow-y-auto">
        {actions.map((act) => (
          <button
            key={act.type}
            type="button"
            onClick={() => handleAction(act.type)}
            className="w-full flex items-center gap-3.5 p-3 rounded-2xl border text-left transition-all hover:border-[var(--accent-brand)] hover:bg-[var(--hover-bg)] active:scale-[0.99] cursor-pointer"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
            }}
          >
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center text-white text-base shrink-0 shadow-sm"
              style={{ background: act.gradient }}
            >
              <i className={`fa-solid ${act.icon}`} aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <strong className="block text-sm font-bold" style={{ color: 'var(--text-main)' }}>
                {act.title}
              </strong>
              <span className="block text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                {act.desc}
              </span>
            </div>
            <i
              className="fa-solid fa-chevron-right text-xs pr-1"
              style={{ color: 'var(--text-muted)' }}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
    </AccessibleModal>
  );
}
