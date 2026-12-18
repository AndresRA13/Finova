import React, { useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';

function DebtForm({ editItem, onClose }) {
  const { addDebt, updateDebt, formatCurrency } = useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const [personOrEntity, setPersonOrEntity] = useState(editItem?.personOrEntity || '');
  const [type, setType] = useState(editItem?.type || 'payable');
  const [amount, setAmount] = useState(editItem?.amount ?? '');
  const [paidAmount, setPaidAmount] = useState(editItem ? editItem.paidAmount ?? 0 : '0');
  const [dueDate, setDueDate] = useState(editItem?.dueDate || '');
  const [description, setDescription] = useState(editItem?.description || '');
  const [saving, setSaving] = useState(false);

  const isPayable = type === 'payable';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numTotal = parseFloat(amount);
    const numPaid = parseFloat(paidAmount) || 0;
    if (!personOrEntity.trim() || !numTotal || numTotal <= 0) {
      await showAlert({
        title: 'Atención',
        text: 'Ingresa el nombre del compromiso y un monto válido.',
        icon: 'warning',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateDebt(editItem.id, {
          personOrEntity,
          type,
          amount: numTotal,
          paidAmount: numPaid,
          dueDate,
          description,
        });
        showToast('Deuda actualizada con éxito', 'success');
      } else {
        await addDebt({
          personOrEntity,
          type,
          amount: numTotal,
          paidAmount: numPaid,
          dueDate,
          description,
        });
        showToast(
          isPayable
            ? `Deuda con "${personOrEntity.trim()}" agregada`
            : 'Compromiso por cobrar registrado',
          'success'
        );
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
        titleId="debt-modal-title"
        title={editItem ? 'Editar Deuda / Compromiso' : 'Nueva Deuda / Compromiso'}
        subtitle="Controla lo que debes o lo que te deben con fecha límite"
        icon="fa-hand-holding-dollar"
        iconGradient={
          isPayable
            ? 'linear-gradient(135deg, #f97316, #ef4444)'
            : 'linear-gradient(135deg, #10b981, #059669)'
        }
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        {/* Segmented Type Selector */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => setType('payable')}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
              isPayable
                ? 'border-rose-500 bg-rose-500/10 text-rose-600 dark:text-rose-400 shadow-xs'
                : 'hover:border-[var(--border-control)]'
            }`}
            style={
              !isPayable
                ? { backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }
                : undefined
            }
          >
            <div className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0 text-xs">
              <i className="fa-solid fa-hand-holding-hand" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold block">Por Pagar</span>
              <span className="text-[10px] block truncate" style={{ color: 'var(--text-muted)' }}>
                Yo debo pagar
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setType('receivable')}
            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
              !isPayable
                ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 shadow-xs'
                : 'hover:border-[var(--border-control)]'
            }`}
            style={
              isPayable
                ? { backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }
                : undefined
            }
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0 text-xs">
              <i className="fa-solid fa-hand-holding-dollar" />
            </div>
            <div className="min-w-0">
              <span className="text-xs font-extrabold block">Por Cobrar</span>
              <span className="text-[10px] block truncate" style={{ color: 'var(--text-muted)' }}>
                Me deben a mí
              </span>
            </div>
          </button>
        </div>

        {/* Hero Amount */}
        <div
          className="p-4 rounded-2xl border text-center"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: isPayable ? 'rgba(244,63,94,0.28)' : 'rgba(16,185,129,0.28)',
          }}
        >
          <label
            htmlFor="debt-hero-amount"
            className="text-[11px] font-bold uppercase tracking-wider block mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Monto Total del Compromiso
          </label>
          <div className="flex items-center justify-center gap-1.5">
            <span className={`text-2xl font-extrabold ${isPayable ? 'text-rose-500' : 'text-emerald-500'}`}>
              $
            </span>
            <input
              id="debt-hero-amount"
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
            <span className="text-xs font-bold mt-1 block" style={{ color: 'var(--text-muted)' }}>
              {formatCurrency(parseFloat(amount))}
            </span>
          )}
        </div>

        <div>
          <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Nombre de la Deuda o Compromiso
          </label>
          <input
            type="text"
            required
            placeholder="Ej. Préstamo Banco, Deuda Carlos, Cuota Moto"
            value={personOrEntity}
            onChange={(e) => setPersonOrEntity(e.target.value)}
            className="fn-input"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Monto Ya Abonado ($)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              placeholder="0"
              value={paidAmount}
              onChange={(e) => setPaidAmount(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Fecha Límite (Opcional)
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="fn-input"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            Descripción / Nota (Opcional)
          </label>
          <input
            type="text"
            placeholder="Ej. Préstamo a 6 cuotas de $250.000"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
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
            {saving ? 'Guardando...' : 'Guardar Deuda'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function DebtModal({ open, editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="debt-modal-title" maxWidth="max-w-[540px]">
      {open && <DebtForm key={editItem?.id || 'new'} editItem={editItem} onClose={onClose} />}
    </AccessibleModal>
  );
}
