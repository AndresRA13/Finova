import React, { useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { getLocalTodayStr } from '../../utils/finance';

function TransferForm({ editItem, onClose }) {
  const { accounts, getAccountBalance, formatCurrency, addTransfer, updateTransfer } = useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const [fromAccountId, setFromAccountId] = useState(editItem?.fromAccountId || '');
  const [toAccountId, setToAccountId] = useState(editItem?.toAccountId || '');
  const [amount, setAmount] = useState(editItem?.amount ?? '');
  const [description, setDescription] = useState(editItem?.description || '');
  const [date, setDate] = useState(editItem?.date || getLocalTodayStr());
  const [saving, setSaving] = useState(false);

  const handleSwap = () => {
    setFromAccountId(toAccountId);
    setToAccountId(fromAccountId);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numAmount = parseFloat(amount);
    if (!fromAccountId || !toAccountId || !numAmount || numAmount <= 0 || !date) {
      await showAlert({
        title: 'Campos requeridos',
        text: 'Por favor complete el fondo de origen, destino, monto y fecha.',
        icon: 'error',
      });
      return;
    }

    if (fromAccountId === toAccountId) {
      await showAlert({
        title: 'Atención',
        text: 'El fondo de origen y destino deben ser diferentes.',
        icon: 'warning',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateTransfer(editItem.id, {
          fromAccountId,
          toAccountId,
          amount: numAmount,
          description,
          date,
        });
        showToast('Transferencia actualizada correctamente', 'success');
      } else {
        await addTransfer({
          fromAccountId,
          toAccountId,
          amount: numAmount,
          description,
          date,
        });
        showToast('Transferencia realizada con éxito', 'success');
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
        titleId="transfer-modal-title"
        title={editItem ? 'Editar Transferencia' : 'Transferir entre Fondos'}
        subtitle="Mueve saldo entre tus tarjetas o cuentas sin afectar tus gastos"
        icon="fa-arrow-right-arrow-left"
        iconGradient="linear-gradient(135deg, #8b5cf6, #6366f1)"
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        {/* Hero Amount Box */}
        <div
          className="p-4 rounded-2xl border text-center"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'rgba(139,92,246,0.3)',
          }}
        >
          <label
            htmlFor="transfer-hero-amount"
            className="text-[11px] font-bold uppercase tracking-wider block mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Monto a Transferir
          </label>
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-2xl font-extrabold text-violet-500">$</span>
            <input
              id="transfer-hero-amount"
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
            <span className="text-xs font-bold text-violet-500 mt-1 block">
              {formatCurrency(parseFloat(amount))}
            </span>
          )}
        </div>

        {/* From -> To Visual Connector */}
        <div
          className="p-4 rounded-2xl border space-y-3 relative"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5 text-rose-500">
              <i className="fa-solid fa-arrow-up-right-from-square mr-1" /> Fondo de Origen (Sale)
            </label>
            <select
              required
              value={fromAccountId}
              onChange={(e) => setFromAccountId(e.target.value)}
              className="fn-select"
            >
              <option value="">Seleccione fondo de origen</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatCurrency(getAccountBalance(acc.id))})
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-center">
            <button
              type="button"
              onClick={handleSwap}
              title="Intercambiar origen y destino"
              aria-label="Intercambiar cuentas"
              className="w-9 h-9 rounded-full bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center shadow-sm cursor-pointer transition-transform active:rotate-180"
            >
              <i className="fa-solid fa-up-down text-xs" aria-hidden="true" />
            </button>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5 text-emerald-500">
              <i className="fa-solid fa-arrow-down-to-line mr-1" /> Fondo de Destino (Entra)
            </label>
            <select
              required
              value={toAccountId}
              onChange={(e) => setToAccountId(e.target.value)}
              className="fn-select"
            >
              <option value="">Seleccione fondo de destino</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatCurrency(getAccountBalance(acc.id))})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Descripción / Nota
            </label>
            <input
              type="text"
              placeholder="Ej. Retiro de Nequi a Efectivo"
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
            style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}
          >
            <i className="fa-solid fa-check" aria-hidden="true" />
            {saving ? 'Procesando...' : 'Confirmar Transferencia'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function TransferModal({ open, editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="transfer-modal-title" maxWidth="max-w-[520px]">
      {open && <TransferForm key={editItem?.id || 'new'} editItem={editItem} onClose={onClose} />}
    </AccessibleModal>
  );
}
