import React, { useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { SAVINGS_ICONS } from '../../utils/finance';

function SavingsGoalForm({ editItem, onClose }) {
  const { addSavingsGoal, updateSavingsGoal, formatCurrency } = useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const [name, setName] = useState(editItem?.name || '');
  const [targetAmount, setTargetAmount] = useState(editItem?.targetAmount ?? '');
  const [categoryIcon, setCategoryIcon] = useState(editItem?.categoryIcon || 'piggy-bank');
  const [targetDate, setTargetDate] = useState(editItem?.targetDate || '');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const numTarget = parseFloat(targetAmount);
    if (!name.trim() || !numTarget || numTarget <= 0) {
      await showAlert({
        title: 'Error',
        text: 'Ingresa un nombre y monto objetivo válido.',
        icon: 'error',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateSavingsGoal(editItem.id, {
          name,
          targetAmount: numTarget,
          categoryIcon,
          targetDate,
        });
        showToast('Meta de ahorro actualizada', 'success');
      } else {
        await addSavingsGoal({
          name,
          targetAmount: numTarget,
          categoryIcon,
          targetDate,
        });
        showToast(`Meta "${name.trim()}" creada con éxito`, 'success');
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
        titleId="savings-modal-title"
        title={editItem ? 'Editar Meta de Ahorro' : 'Nueva Meta de Ahorro'}
        subtitle="Define tu próximo objetivo y visualiza tu progreso"
        icon="fa-piggy-bank"
        iconGradient="linear-gradient(135deg, #ec4899, #d946ef)"
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        <div
          className="p-4 rounded-2xl border text-center"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'rgba(236,72,153,0.3)',
          }}
        >
          <label
            htmlFor="savings-hero-target"
            className="text-[11px] font-bold uppercase tracking-wider block mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            Monto Objetivo
          </label>
          <div className="flex items-center justify-center gap-1.5">
            <span className="text-2xl font-extrabold text-pink-500">$</span>
            <input
              id="savings-hero-target"
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="0"
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value)}
              className="bg-transparent border-none outline-none text-3xl font-extrabold text-center w-48 max-w-full"
              style={{ color: 'var(--text-main)' }}
            />
          </div>
          {parseFloat(targetAmount) > 0 && (
            <span className="text-xs font-bold text-pink-500 mt-1 block">
              Meta: {formatCurrency(parseFloat(targetAmount))}
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Nombre de la Meta
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Casamiento, Moto, Viaje"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Fecha Objetivo (Opcional)
            </label>
            <input
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="fn-input"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
            Icono Temático
          </label>
          <div className="grid grid-cols-3 gap-2">
            {SAVINGS_ICONS.map((ic) => {
              const active = categoryIcon === ic.value;
              return (
                <button
                  key={ic.value}
                  type="button"
                  onClick={() => setCategoryIcon(ic.value)}
                  className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1 text-center transition-all cursor-pointer ${
                    active ? 'shadow-xs scale-[1.02]' : 'hover:border-[var(--border-control)]'
                  }`}
                  style={{
                    backgroundColor: active ? ic.bg : 'var(--input-bg)',
                    borderColor: active ? ic.color : 'var(--border-glass)',
                  }}
                >
                  <i className={`fa-solid ${ic.icon} text-base`} style={{ color: ic.color }} />
                  <span
                    className="text-[10px] font-bold truncate max-w-full"
                    style={{ color: active ? 'var(--text-main)' : 'var(--text-muted)' }}
                  >
                    {ic.label.split(' / ')[0]}
                  </span>
                </button>
              );
            })}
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
            <i className="fa-solid fa-check" aria-hidden="true" />
            {saving ? 'Guardando...' : 'Guardar Meta'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function SavingsGoalModal({ open, editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="savings-modal-title" maxWidth="max-w-[520px]">
      {open && <SavingsGoalForm key={editItem?.id || 'new'} editItem={editItem} onClose={onClose} />}
    </AccessibleModal>
  );
}
