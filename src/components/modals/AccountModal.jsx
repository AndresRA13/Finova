import React, { useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import AccountDebitCard from '../accounts/AccountDebitCard';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { ACCOUNT_TYPES, ACCOUNT_COLORS } from '../../utils/finance';

function AccountForm({ editItem, onClose }) {
  const { addAccount, updateAccount, formatCurrency } = useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const [name, setName] = useState(editItem?.name || '');
  const [type, setType] = useState(editItem?.type || 'digital');
  const [balance, setBalance] = useState(editItem ? editItem.balance ?? 0 : '');
  const [color, setColor] = useState(editItem?.color || '#059669');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      await showAlert({
        title: 'Error',
        text: 'Por favor ingrese el nombre del fondo.',
        icon: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateAccount(editItem.id, { name, type, balance, color });
        showToast(`Fondo "${name.trim()}" actualizado`, 'success');
      } else {
        await addAccount({ name, type, balance, color });
        showToast(`Fondo "${name.trim()}" creado con éxito`, 'success');
      }
      onClose();
    } catch (err) {
      await showAlert({ title: 'Error', text: err.message, icon: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const previewBalance = parseFloat(balance) || 0;

  return (
    <>
      <ModalHeader
        titleId="account-modal-title"
        title={editItem ? 'Editar Fondo / Cuenta' : 'Nuevo Fondo / Cuenta'}
        subtitle="Personaliza tu tarjeta o billetera en tiempo real"
        icon="fa-credit-card"
        iconGradient={`linear-gradient(135deg, ${color}, #090a0d)`}
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        {/* Live Debit Card Preview */}
        <AccountDebitCard
          isPreview
          account={{
            id: editItem?.id || name || 'preview',
            name: name.trim() || 'Mi Nuevo Fondo',
            type,
            balance: previewBalance,
            color,
          }}
          balance={previewBalance}
          formatCurrency={formatCurrency}
        />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Nombre del Fondo
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Nequi, Bancolombia, Efectivo"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Saldo Inicial ($)
            </label>
            <input
              type="number"
              step="0.01"
              required
              placeholder="Ej. 50000"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="fn-input"
            />
          </div>
        </div>

        {/* Visual Card Type Selector */}
        <div>
          <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
            Tipo de Fondo
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {ACCOUNT_TYPES.map((t) => {
              const active = type === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setType(t.value)}
                  className={`p-2.5 rounded-xl border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 font-bold shadow-xs'
                      : 'hover:border-[var(--border-control)]'
                  }`}
                  style={
                    !active
                      ? { backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }
                      : undefined
                  }
                >
                  <i className={`fa-solid ${t.icon} text-xs shrink-0`} aria-hidden="true" />
                  <span className="text-xs truncate">{t.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Card Color Picker */}
        <div>
          <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
            Color de Tarjeta
          </label>
          <div className="flex items-center gap-2.5 flex-wrap">
            {ACCOUNT_COLORS.map((c) => (
              <button
                key={c.value}
                type="button"
                onClick={() => setColor(c.value)}
                title={c.label}
                aria-label={c.label}
                className={`w-9 h-9 rounded-full cursor-pointer transition-all flex items-center justify-center text-white border-2 ${
                  color === c.value
                    ? 'scale-110 border-black dark:border-white shadow-md ring-2 ring-offset-2 ring-emerald-500/40'
                    : 'border-white/30 opacity-85 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.value }}
              >
                {color === c.value && <i className="fa-solid fa-check text-xs" />}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="fn-btn-secondary px-5 py-3 text-sm"
          >
            Cancelar
          </button>
          <button type="submit" disabled={saving} className="fn-btn-primary flex-1 py-3 text-sm">
            <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
            {saving ? 'Guardando...' : editItem ? 'Actualizar Fondo' : 'Guardar Fondo'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function AccountModal({ open, editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="account-modal-title" maxWidth="max-w-[540px]">
      {open && <AccountForm key={editItem?.id || 'new'} editItem={editItem} onClose={onClose} />}
    </AccessibleModal>
  );
}
