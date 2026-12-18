import React, { useState, useMemo } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import {
  computeDefaultNextBillingDate,
  computeLoanMetrics,
  computeLoanMonthlyInterest,
  getLocalTodayStr,
  parseYMD,
} from '../../utils/finance';

function getInitialLoanState(editItem) {
  if (editItem) {
    const m = computeLoanMetrics(editItem);
    const unpaidExact =
      m.monthlyInterest > 0
        ? Math.round((m.interestRemaining / m.monthlyInterest) * 100) / 100
        : 0;
    const hasPrior =
      m.accruedMonths > 0 || m.principalPaid > 0 || m.interestPaid > 0 || Boolean(editItem.isLegacy);

    return {
      borrowerName: editItem.borrowerName || '',
      principalAmount: editItem.principalAmount ?? '',
      interestMode: editItem.interestMode || 'percentage',
      perMillionRate: editItem.perMillionRate ?? '',
      interestRate: editItem.interestRate ?? '',
      fixedVal: editItem.interestMode === 'fixed' ? editItem.monthlyInterestAmount ?? '' : '',
      recalcOnRemaining: Boolean(editItem.recalcOnRemaining),
      startDate: editItem.startDate || getLocalTodayStr(),
      billingDay: editItem.billingDay || 1,
      isLegacy: hasPrior,
      unpaidMonths: String(unpaidExact),
      origUnpaidStr: String(unpaidExact),
      principalPaid: String(m.principalPaid),
      interestPaid: String(m.interestPaid),
      origIntPaidStr: String(m.interestPaid),
      nextBillingDate: editItem.nextBillingDate || '',
      notes: editItem.notes || '',
    };
  }

  const todayStr = getLocalTodayStr();
  const parsed = parseYMD(todayStr);
  const bDay = parsed ? parsed.day : 1;
  return {
    borrowerName: '',
    principalAmount: '',
    interestMode: 'per_million',
    perMillionRate: '',
    interestRate: '',
    fixedVal: '',
    recalcOnRemaining: false,
    startDate: todayStr,
    billingDay: bDay,
    isLegacy: false,
    unpaidMonths: '0',
    origUnpaidStr: '',
    principalPaid: '0',
    interestPaid: '0',
    origIntPaidStr: '',
    nextBillingDate: computeDefaultNextBillingDate(todayStr, bDay, false, 0),
    notes: '',
  };
}

function LoanForm({ editItem, onClose }) {
  const { accounts, getAccountBalance, formatCurrency, addLoan, updateLoan } = useFinova();
  const { showToast } = useToast();
  const { showAlert } = useConfirm();

  const [init] = useState(() => getInitialLoanState(editItem));

  const [borrowerName, setBorrowerName] = useState(init.borrowerName);
  const [principalAmount, setPrincipalAmount] = useState(init.principalAmount);
  const [interestMode, setInterestMode] = useState(init.interestMode);
  const [perMillionRate, setPerMillionRate] = useState(init.perMillionRate);
  const [interestRate, setInterestRate] = useState(init.interestRate);
  const [fixedVal, setFixedVal] = useState(init.fixedVal);
  const [recalcOnRemaining, setRecalcOnRemaining] = useState(init.recalcOnRemaining);
  const [startDate, setStartDate] = useState(init.startDate);
  const [billingDay, setBillingDay] = useState(init.billingDay);
  const [isLegacy, setIsLegacy] = useState(init.isLegacy);
  const [unpaidMonths, setUnpaidMonths] = useState(init.unpaidMonths);
  const [principalPaid, setPrincipalPaid] = useState(init.principalPaid);
  const [interestPaid, setInterestPaid] = useState(init.interestPaid);
  const [nextBillingDate, setNextBillingDate] = useState(init.nextBillingDate);
  const [accountOriginId, setAccountOriginId] = useState('');
  const [notes, setNotes] = useState(init.notes);
  const [saving, setSaving] = useState(false);

  const monthlyInterestPreview = useMemo(() => {
    return computeLoanMonthlyInterest(
      principalAmount,
      interestMode,
      interestRate,
      fixedVal,
      perMillionRate
    );
  }, [principalAmount, interestMode, interestRate, fixedVal, perMillionRate]);

  const previewText = useMemo(() => {
    const p = parseFloat(principalAmount) || 0;
    if (interestMode === 'per_million') {
      const millions = Math.round((p / 1000000) * 100) / 100;
      return `Interés mensual: ${formatCurrency(monthlyInterestPreview)} / mes (${millions} millón(es) × ${formatCurrency(parseFloat(perMillionRate) || 0)})`;
    }
    if (interestMode === 'percentage') {
      return `Interés mensual: ${formatCurrency(monthlyInterestPreview)} / mes (${parseFloat(interestRate) || 0}% sobre ${formatCurrency(p)})`;
    }
    const equivPct = p > 0 ? ((monthlyInterestPreview / p) * 100).toFixed(2) : '0';
    return `Interés mensual fijo: ${formatCurrency(monthlyInterestPreview)} / mes (${equivPct}% aprox. del capital)`;
  }, [principalAmount, interestMode, perMillionRate, interestRate, monthlyInterestPreview, formatCurrency]);

  const legacyPreviewText = useMemo(() => {
    const um = Math.max(0, parseFloat(unpaidMonths) || 0);
    const total = Math.round(um * monthlyInterestPreview * 100) / 100;
    return `${um} mes(es) × ${formatCurrency(monthlyInterestPreview)} = ${formatCurrency(total)} de intereses iniciales pendientes.`;
  }, [unpaidMonths, monthlyInterestPreview, formatCurrency]);

  const handleStartDateChange = (val) => {
    setStartDate(val);
    const parsed = parseYMD(val);
    const nextDay = parsed ? parsed.day : billingDay;
    if (parsed) setBillingDay(nextDay);
    if (!editItem) {
      setNextBillingDate(
        computeDefaultNextBillingDate(val, nextDay, isLegacy, parseFloat(unpaidMonths) || 0)
      );
    }
  };

  const handleBillingDayChange = (val) => {
    const d = Math.max(1, Math.min(31, parseInt(val, 10) || 1));
    setBillingDay(d);
    if (!editItem) {
      setNextBillingDate(
        computeDefaultNextBillingDate(startDate, d, isLegacy, parseFloat(unpaidMonths) || 0)
      );
    }
  };

  const handleLegacyToggle = (checked) => {
    setIsLegacy(checked);
    if (checked) setAccountOriginId('');
    if (!editItem) {
      setNextBillingDate(
        computeDefaultNextBillingDate(startDate, billingDay, checked, parseFloat(unpaidMonths) || 0)
      );
    }
  };

  const handleUnpaidMonthsChange = (val) => {
    setUnpaidMonths(val);
    if (!editItem) {
      setNextBillingDate(
        computeDefaultNextBillingDate(startDate, billingDay, isLegacy, parseFloat(val) || 0)
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const principal = parseFloat(principalAmount);
    if (!borrowerName.trim() || !principal || principal <= 0) {
      await showAlert({
        title: 'Atención',
        text: 'Ingresa el nombre del deudor y un monto de préstamo válido.',
        icon: 'warning',
      });
      return;
    }

    if (monthlyInterestPreview <= 0) {
      await showAlert({
        title: 'Atención',
        text: 'Ingresa un porcentaje o valor de interés mensual mayor a 0.',
        icon: 'warning',
      });
      return;
    }

    setSaving(true);
    try {
      if (editItem?.id) {
        await updateLoan(editItem, {
          borrowerName,
          principalAmount: principal,
          interestMode,
          perMillionRate,
          interestRate,
          fixedVal,
          recalcOnRemaining,
          startDate,
          billingDay,
          isLegacy,
          unpaidMonths,
          principalPaid,
          interestPaid,
          nextBillingDate,
          notes,
          unpaidChanged: String(unpaidMonths) !== init.origUnpaidStr,
          intPaidChanged: String(interestPaid) !== init.origIntPaidStr,
        });
        showToast('Préstamo actualizado correctamente', 'success');
      } else {
        await addLoan({
          borrowerName,
          principalAmount: principal,
          interestMode,
          perMillionRate,
          interestRate,
          fixedVal,
          recalcOnRemaining,
          startDate,
          billingDay,
          isLegacy,
          unpaidMonths,
          principalPaid,
          interestPaid,
          nextBillingDate,
          accountOriginId,
          notes,
        });
        showToast(`Préstamo a ${borrowerName.trim()} guardado correctamente`, 'success');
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
        titleId="loan-modal-title"
        title={editItem ? 'Editar Préstamo Personal' : 'Nuevo Préstamo Personal'}
        subtitle="Separa capital e interés mensual con cobro automático"
        icon="fa-file-invoice-dollar"
        iconGradient="linear-gradient(135deg, #0ea5e9, #059669)"
        onClose={onClose}
      />

      <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-user mr-1.5" /> Persona / Deudor
            </label>
            <input
              type="text"
              required
              placeholder="Ej. Juan Pérez, María López"
              value={borrowerName}
              onChange={(e) => setBorrowerName(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-coins mr-1.5" /> Capital Prestado ($)
            </label>
            <input
              type="number"
              step="0.01"
              min="1"
              required
              placeholder="Ej. 4000000"
              value={principalAmount}
              onChange={(e) => setPrincipalAmount(e.target.value)}
              className="fn-input"
            />
          </div>
        </div>

        {/* Segmented Interest Mode Selector */}
        <div>
          <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-sliders mr-1.5" /> Modalidad de Interés Mensual
          </label>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {[
              { id: 'per_million', label: '$ / Millón' },
              { id: 'percentage', label: '% Mensual' },
              { id: 'fixed', label: 'Valor Fijo' },
            ].map((m) => {
              const active = interestMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setInterestMode(m.id)}
                  className={`py-2.5 px-2 rounded-xl border text-xs font-extrabold cursor-pointer transition-all ${
                    active
                      ? 'border-emerald-500 bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                      : 'hover:border-[var(--border-control)]'
                  }`}
                  style={
                    !active
                      ? { backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)', color: 'var(--text-muted)' }
                      : undefined
                  }
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          {interestMode === 'per_million' && (
            <div>
              <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Valor por cada Millón ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej. 30000"
                value={perMillionRate}
                onChange={(e) => setPerMillionRate(e.target.value)}
                className="fn-input"
              />
            </div>
          )}

          {interestMode === 'percentage' && (
            <div>
              <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Porcentaje Mensual (%)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej. 3 o 5"
                value={interestRate}
                onChange={(e) => setInterestRate(e.target.value)}
                className="fn-input"
              />
            </div>
          )}

          {interestMode === 'fixed' && (
            <div>
              <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                Valor Interés Mensual ($)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                placeholder="Ej. 150000"
                value={fixedVal}
                onChange={(e) => setFixedVal(e.target.value)}
                className="fn-input"
              />
            </div>
          )}
        </div>

        <div
          className="p-3.5 rounded-2xl border text-xs font-bold flex items-center gap-2.5"
          style={{
            backgroundColor: 'var(--accent-brand-dim)',
            borderColor: 'var(--accent-brand-ring)',
            color: 'var(--brand-adaptive)',
          }}
        >
          <i className="fa-solid fa-calculator shrink-0 text-sm" aria-hidden="true" />
          <span>{previewText}</span>
        </div>

        {interestMode !== 'fixed' && (
          <label className="flex items-start gap-2.5 text-xs cursor-pointer" style={{ color: 'var(--text-main)' }}>
            <input
              type="checkbox"
              checked={recalcOnRemaining}
              onChange={(e) => setRecalcOnRemaining(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-600"
            />
            <span>Reducir interés mensual proporcionalmente cuando abone al capital</span>
          </label>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Fecha Préstamo
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => handleStartDateChange(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Día Cobro (1-31)
            </label>
            <input
              type="number"
              min="1"
              max="31"
              required
              value={billingDay}
              onChange={(e) => handleBillingDayChange(e.target.value)}
              className="fn-input"
            />
          </div>

          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              Próx. Cobro
            </label>
            <input
              type="date"
              required
              value={nextBillingDate}
              onChange={(e) => setNextBillingDate(e.target.value)}
              className="fn-input"
            />
          </div>
        </div>

        <div
          className="p-3.5 rounded-2xl border border-dashed"
          style={{
            backgroundColor: 'var(--input-bg)',
            borderColor: 'var(--border-control)',
          }}
        >
          <label className="flex items-start gap-2.5 text-xs cursor-pointer" style={{ color: 'var(--text-main)' }}>
            <input
              type="checkbox"
              checked={isLegacy}
              onChange={(e) => handleLegacyToggle(e.target.checked)}
              className="mt-0.5 w-4 h-4 accent-emerald-600"
            />
            <span>
              <strong>Préstamo previo sin digitalizar</strong> (Ya tiene meses sin pagar o abonos previos)
            </span>
          </label>

          {isLegacy && (
            <div className="mt-3 space-y-3">
              <div>
                <label className="text-xs font-bold block mb-1" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-hourglass-half mr-1" /> Meses de intereses ya vencidos / sin pagar
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={unpaidMonths}
                  onChange={(e) => handleUnpaidMonthsChange(e.target.value)}
                  className="fn-input"
                />
                <small className="text-[11px] block mt-1" style={{ color: 'var(--text-muted)' }}>
                  {legacyPreviewText}
                </small>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    Capital Ya Abonado ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={principalPaid}
                    onChange={(e) => setPrincipalPaid(e.target.value)}
                    className="fn-input"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold block mb-1" style={{ color: 'var(--text-muted)' }}>
                    Intereses Ya Pagados ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={interestPaid}
                    onChange={(e) => setInterestPaid(e.target.value)}
                    className="fn-input"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {!editItem && !isLegacy && (
          <div>
            <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-building-columns mr-1.5" /> Descontar Capital de un Fondo (Opcional)
            </label>
            <select
              value={accountOriginId}
              onChange={(e) => setAccountOriginId(e.target.value)}
              className="fn-select"
            >
              <option value="">No descontar de ningún fondo (solo registro)</option>
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({formatCurrency(getAccountBalance(acc.id))})
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-note-sticky mr-1.5" /> Descripción / Notas (Opcional)
          </label>
          <input
            type="text"
            placeholder="Ej. Préstamo acordado a palabra o con letra"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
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
            {saving ? 'Guardando...' : 'Guardar Préstamo'}
          </button>
        </div>
      </form>
    </>
  );
}

export default function LoanModal({ open, editItem = null, onClose }) {
  return (
    <AccessibleModal open={open} onClose={onClose} titleId="loan-modal-title" maxWidth="max-w-[590px]">
      {open && <LoanForm key={editItem?.id || 'new'} editItem={editItem} onClose={onClose} />}
    </AccessibleModal>
  );
}
