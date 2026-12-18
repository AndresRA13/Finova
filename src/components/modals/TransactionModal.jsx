import React, { useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  getLocalTodayStr,
} from '../../utils/finance';

function TransactionForm({ type, editItem, onClose }) {
  const { accounts, getAccountBalance, formatCurrency, addTransaction, updateTransaction } =
    useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const isIncome = type === 'income';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const [amount, setAmount] = useState(editItem?.amount ?? '');
  const [category, setCategory] = useState(editItem?.category || '');
  const [accountId, setAccountId] = useState(editItem?.accountId ?? '');
  const [description, setDescription] = useState(editItem?.description ?? '');
  const [date, setDate] = useState(editItem?.date || getLocalTodayStr());
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!numAmount || numAmount <= 0 || !category || !date) {
      await showAlert({
        title: 'Campos incompletos',
        text: 'Por favor ingresa un monto válido, selecciona una categoría y fecha.',
        icon: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateTransaction(editItem.id, {
          type,
          amount: numAmount,
          category,
          accountId,
          description,
          date,
        });
        showToast(`${isIncome ? 'Ingreso' : 'Gasto'} actualizado exitosamente`, 'success');
      } else {
        await addTransaction({
          type,
          amount: numAmount,
          category,
          accountId,
          description,
          date,
        });
        showToast(`${isIncome ? 'Ingreso' : 'Gasto'} añadido exitosamente`, 'success');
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
        titleId="tx-modal-title"
        title={
          editItem
            ? `Editar ${isIncome ? 'Ingreso' : 'Gasto'}`
            : `Añadir ${isIncome ? 'Ingreso' : 'Gasto'}`
        }
        subtitle={
          isIncome
            ? 'Registra una entrada de dinero en tus cuentas'
            : 'Controla tus salidas y vincula un fondo de origen'
        }
        icon={isIncome ? 'fa-arrow-trend-up' : 'fa-money-bill-trend-up'}
        iconGradient={
          isIncome
            ? 'linear-gradient(135deg, #10b981, #059669)'
            : 'linear-gradient(135deg, #f43f5e, #e11d48)'
        }
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        {/* Hero Amount Box */}
        <div
          className="p-4 rounded-2xl border text-center"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: isIncome ? 'rgba(16,185,129,0.3)' : 'rgba(244,63,94,0.3)',
          }}
        >
          <label
            htmlFor="tx-hero-amount"
            className="text-[11px] font-bold uppercase tracking-wider block mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Monto del {isIncome ? 'Ingreso' : 'Gasto'}
          </label>
          <div className="flex items-center justify-center gap-1.5">
            <span
              className={`text-2xl font-extrabold ${
                isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
              }`}
            >
              $
            </span>
            <input
              id="tx-hero-amount"
              type="number"
              step="0.01"
              min="0.01"
              required
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="bg-transparent border-none outline-none text-3xl font-extrabold text-center w-48 max-w-full"
              style={{ color: 'var(--text-main)' }}
            />
          </div>
          {parseFloat(amount) > 0 && (
            <span
              className={`text-xs font-bold mt-1 block ${
                isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
              }`}
            >
              {isIncome ? '+' : '-'}
              {formatCurrency(parseFloat(amount))}
            </span>
          )}
        </div>

        {/* Visual Category Chips */}
        <div>
          <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
            Categoría
          </label>
          <div className="grid grid-cols-3 gap-2">
            {categories.map((cat) => {
              const active = category === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setCategory(cat.value)}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 text-center transition-all cursor-pointer ${
                    active ? 'shadow-xs scale-[1.02]' : 'hover:border-[var(--border-control)]'
                  }`}
                  style={{
                    backgroundColor: active ? cat.bg : 'var(--input-bg)',
                    borderColor: active ? cat.color : 'var(--border-glass)',
                  }}
                >
                  <i
                    className={`fa-solid ${cat.icon} text-sm`}
                    style={{ color: cat.color }}
                    aria-hidden="true"
                  />
                  <span
                    className="text-[11px] font-bold leading-tight truncate max-w-full"
                    style={{ color: active ? 'var(--text-main)' : 'var(--text-muted)' }}
                  >
                    {cat.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Account Selector */}
        <div>
          <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-building-columns mr-1.5" aria-hidden="true" />
            {isIncome ? 'Fondo / Cuenta de Destino' : 'Fondo / Cuenta de Origen'}
          </label>
          <select
            value={accountId}
            onChange={(e) => setAccountId(e.target.value)}
            className="fn-select"
          >
            <option value="">
              {accounts.length === 0
                ? 'Sin Fondo Asignado (General)'
                : 'Seleccione un fondo (opcional)'}
            </option>
            {accounts.map((acc) => (
              <option key={acc.id} value={acc.id}>
                {acc.name} ({formatCurrency(getAccountBalance(acc.id))})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Descripción
            </label>
            <input
              type="text"
              placeholder="Ej. Almuerzo, Pago quincena..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Fecha
            </label>
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="fn-input"
            />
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
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-3 rounded-xl font-bold text-sm text-white cursor-pointer transition-all shadow-sm disabled:opacity-60 inline-flex items-center justify-center gap-2"
            style={{
              background: isIncome
                ? 'linear-gradient(135deg, #10b981, #059669)'
                : 'linear-gradient(135deg, #f43f5e, #e11d48)',
            }}
          >
            <i className="fa-solid fa-check" aria-hidden="true" />
            {saving ? 'Guardando...' : editItem ? 'Guardar Cambios' : `Guardar ${isIncome ? 'Ingreso' : 'Gasto'}`}
          </button>
        </div>
      </form>
    </>
  );
}

export default function TransactionModal({ open, type = 'income', editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="tx-modal-title" maxWidth="max-w-[520px]">
      {open && (
        <TransactionForm
          key={`${type}-${editItem?.id || 'new'}`}
          type={type}
          editItem={editItem}
          onClose={onClose}
        />
      )}
    </AccessibleModal>
  );
}
