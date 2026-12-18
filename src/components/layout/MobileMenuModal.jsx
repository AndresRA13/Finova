import React from 'react';
import { useNavigate } from 'react-router-dom';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';

export default function MobileMenuModal({ open, onClose }) {
  const navigate = useNavigate();

  const menuCards = [
    { to: '/accounts', label: 'Fondos', icon: 'fa-building-columns', gradient: 'linear-gradient(135deg, #059669, #0d9488)' },
    { to: '/savings', label: 'Ahorros', icon: 'fa-piggy-bank', gradient: 'linear-gradient(135deg, #ec4899, #d946ef)' },
    { to: '/debts', label: 'Deudas', icon: 'fa-hand-holding-dollar', gradient: 'linear-gradient(135deg, #f97316, #ef4444)' },
    { to: '/loans', label: 'Préstamos', icon: 'fa-file-invoice-dollar', gradient: 'linear-gradient(135deg, #0ea5e9, #059669)' },
    { to: '/budget', label: 'Presupuesto', icon: 'fa-wallet', gradient: 'linear-gradient(135deg, #10b981, #047857)' },
    { to: '/reports', label: 'Reportes', icon: 'fa-chart-pie', gradient: 'linear-gradient(135deg, #8b5cf6, #6366f1)' },
    { to: '/profile', label: 'Perfil', icon: 'fa-circle-user', gradient: 'linear-gradient(135deg, #064e3b, #059669)' },
    { to: '/settings', label: 'Configuración', icon: 'fa-gear', gradient: 'linear-gradient(135deg, #475569, #1e293b)' },
  ];

  const handleGo = (to) => {
    onClose();
    navigate(to);
  };

  return (
    <AccessibleModal open={open} onClose={onClose} titleId="mobile-menu-title" maxWidth="max-w-[500px]">
      <ModalHeader
        titleId="mobile-menu-title"
        title="Menú de Navegación"
        subtitle="Accede a todos los módulos de Finova"
        icon="fa-compass"
        iconGradient="linear-gradient(135deg, #10b981, #059669)"
        onClose={onClose}
      />

      <div className="p-4 grid grid-cols-2 gap-3 overflow-y-auto">
        {menuCards.map((card) => (
          <button
            key={card.to}
            type="button"
            onClick={() => handleGo(card.to)}
            className="flex flex-col items-center justify-center gap-2.5 p-4 rounded-2xl border transition-all hover:border-[var(--accent-brand)] hover:bg-[var(--hover-bg)] active:scale-95 cursor-pointer"
            style={{
              backgroundColor: 'var(--input-bg)',
              borderColor: 'var(--border-glass)',
            }}
          >
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white text-lg shadow-sm"
              style={{ background: card.gradient }}
            >
              <i className={`fa-solid ${card.icon}`} aria-hidden="true" />
            </div>
            <span className="text-xs font-bold" style={{ color: 'var(--text-main)' }}>
              {card.label}
            </span>
          </button>
        ))}
      </div>
    </AccessibleModal>
  );
}
