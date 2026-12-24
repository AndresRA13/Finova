import React, { useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { EXPENSE_CATEGORIES, getCategoryMeta, getCurrentMonthStr } from '../../utils/finance';

function BudgetForm({ editItem, onClose }) {
  const { addBudget, updateBudget, formatCurrency } = useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const [category, setCategory] = useState(editItem?.category || '');
  const [amount, setAmount] = useState(editItem?.amount ?? '');
  const [month, setMonth] = useState(editItem?.month || getCurrentMonthStr());
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!category || !numAmount || numAmount <= 0 || !month) {
      await showAlert({
        title: 'Error',
        text: 'Por favor selecciona categoría, monto límite y mes.',
        icon: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateBudget(editItem.id, { category, amount: numAmount, month });
        showToast('Presupuesto actualizado exitosamente', 'success');
      } else {
        await addBudget({ category, amount: numAmount, month });
        showToast('Presupuesto añadido exitosamente', 'success');
      }
      onClose();
    } catch (err) {
      await showAlert({ title: 'Error', text: err.message, icon: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <ModalHeader
        titleId="budget-modal-title"
        title={editItem ? 'Editar Presupuesto' : 'Añadir Presupuesto'}
        subtitle="Fija un límite mensual para mantener tus gastos bajo control"
        icon="fa-wallet"
        iconGradient="linear-gradient(135deg, #0d9488, #059669)"
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        <div
          className="p-4 rounded-2xl border text-center"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'var(--accent-brand-ring)',
          }}
        >
          <label
            htmlFor="budget-hero-amount"
            className="text-[11px] font-bold uppercase tracking-wider block mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Límite Mensual
          </label>
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-2xl font-extrabold" style={{ color: 'var(--brand-adaptive)' }}>
              $
            </span>
            <input
              id="budget-hero-amount"
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-transparent border-none outline-none text-3xl font-extrabold text-center w-48 max-w-full"
              style={{ color: 'var(--text-main)' }}
            />
          </div>
          {parseFloat(amount) > 0 && (
            <span className="text-xs font-bold mt-1 block" style={{ color: 'var(--brand-adaptive)' }}>
              Tope: {formatCurrency(parseFloat(amount))}
            </span>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label className="text-xs font-bold" style={{ color: 'var(--text-muted)' }}>
              Categoría
            </label>
            {category && !EXPENSE_CATEGORIES.some((c) => c.value === category) && (
              <span
                className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: getCategoryMeta(category).bg,
                  color: getCategoryMeta(category).color,
                }}
              >
                Actual: {getCategoryMeta(category).label}
              </span>
            )}
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-[224px] sm:max-h-[248px] overflow-y-auto pr-1">
            {EXPENSE_CATEGORIES.map((c) => {
              const active = category === c.value;
              return (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setCategory(c.value)}
                  className={`p-2 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer min-h-[62px] ${
                    active ? 'shadow-xs scale-[1.02]' : 'hover:border-[var(--border-control)]'
                  }`}
                  style={{
                    backgroundColor: active ? c.bg : 'var(--input-bg)',
                    borderColor: active ? c.color : 'var(--border-glass)',
                  }}
                >
                  <i className={`fa-solid ${c.icon} text-sm`} style={{ color: c.color }} />
                  <span
                    className="text-[10.5px] font-bold leading-tight line-clamp-2 max-w-full"
                    style={{ color: active ? 'var(--text-main)' : 'var(--text-muted)' }}
                  >
                    {c.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Mes del Presupuesto
          </label>
          <input
            type="month"
            required
            value={month}
            onChange={(e) => setMonth(e.target.value)}
            className="fn-input"
          />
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
            <i className="fa-solid fa-check" aria-hidden="true" />
            {saving ? 'Guardando...' : 'Guardar Presupuesto'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function BudgetModal({ open, editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="budget-modal-title" maxWidth="max-w-[500px]">
      {open && <BudgetForm key={editItem?.id || 'new'} editItem={editItem} onClose={onClose} />}
    </AccessibleModal>
  );
}
