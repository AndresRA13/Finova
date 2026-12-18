import React, { useMemo, useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  formatDisplayDate,
  getLocalTodayStr,
  sortNewestFirst,
} from '../../utils/finance';

export default function DebtsView() {
  const {
    debts,
    accounts,
    formatCurrency,
    getAccountBalance,
    openQuickModal,
    deleteDebt,
    executeDebtPayment,
    fetchDebtHistory,
  } = useFinova();
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();

  // Payment modal state
  const [payDebt, setPayDebt] = useState(null);
  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState('');
  const [payDesc, setPayDesc] = useState('');
  const [payDate, setPayDate] = useState(getLocalTodayStr());
  const [paying, setPaying] = useState(false);

  // History modal state
  const [historyDebt, setHistoryDebt] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const metrics = useMemo(() => {
    let totalPayable = 0;
    let totalReceivable = 0;
    let activeCount = 0;
    let completedCount = 0;

    debts.forEach((d) => {
      const amount = parseFloat(d.amount) || 0;
      const paid = parseFloat(d.paidAmount) || 0;
      const remaining = Math.max(0, amount - paid);

      if (d.status === 'completed' || remaining <= 0) {
        completedCount += 1;
      } else {
        activeCount += 1;
        if (d.type === 'payable') totalPayable += remaining;
        else totalReceivable += remaining;
      }
    });

    return { totalPayable, totalReceivable, activeCount, completedCount };
  }, [debts]);

  const sortedDebts = useMemo(() => sortNewestFirst(debts), [debts]);

  const openPayModal = (debt) => {
    const remaining = Math.max(0, (parseFloat(debt.amount) || 0) - (parseFloat(debt.paidAmount) || 0));
    setPayDebt(debt);
    setPayAmount(remaining > 0 ? String(remaining) : '');
    setPayAccountId(accounts[0]?.id || '');
    setPayDesc('');
    setPayDate(getLocalTodayStr());
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payDebt) return;
    const val = parseFloat(payAmount);
    if (!val || val <= 0) {
      await showAlert({
        title: 'Error',
        text: 'Ingresa un monto válido para el pago o cobro.',
        icon: 'error',
      });
      return;
    }
    if (!payAccountId) {
      await showAlert({
        title: 'Error',
        text: 'Selecciona un fondo o cuenta activa para realizar la transacción.',
        icon: 'error',
      });
      return;
    }

    setPaying(true);
    try {
      const res = await executeDebtPayment(payDebt, {
        amount: val,
        accountId: payAccountId,
        date: payDate,
        note: payDesc,
      });
      const isPayable = payDebt.type === 'payable';
      showToast(
        res?.isCompleted
          ? `¡Deuda con "${payDebt.personOrEntity}" saldada!`
          : isPayable
          ? `Se descontaron ${formatCurrency(val)} de "${res?.accountName}"`
          : `Se sumaron ${formatCurrency(val)} a "${res?.accountName}"`,
        'success'
      );
      setPayDebt(null);
    } catch (err) {
      await showAlert({ title: 'Error', text: err.message, icon: 'error' });
    } finally {
      setPaying(false);
    }
  };

  const handleOpenHistory = async (debt) => {
    setHistoryDebt(debt);
    setHistoryList([]);
    setLoadingHistory(true);
    try {
      const list = await fetchDebtHistory(debt.id);
      setHistoryList(sortNewestFirst(list));
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async (debt) => {
    const ok = await confirm({
      title: `¿Eliminar "${debt.personOrEntity}"?`,
      text: 'Se borrará este registro de deuda y su historial de pagos.',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteDebt(debt.id);
    showToast('Registro de deuda eliminado', 'success');
  };

  const todayStr = getLocalTodayStr();

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Deudas y Compromisos</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Gestiona lo que debes y te deben, y realiza pagos vinculados a tus fondos
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickModal('debt')}
          className="fn-btn-primary px-4 py-2.5 text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-circle-plus" aria-hidden="true" />
          <span>Nueva Deuda</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-rose-500/14 text-rose-500 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-hand-holding-dollar" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Total por Pagar
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 text-rose-600 dark:text-rose-400 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(metrics.totalPayable)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-arrow-trend-down mr-1" /> Saldo pendiente de tus deudas
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-hand-holding-hand" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Total por Cobrar
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(metrics.totalReceivable)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-arrow-trend-up mr-1" /> Dinero que te deben a ti
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-clock-rotate-left" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Deudas Activas
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{metrics.activeCount}</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-list-check mr-1" /> En proceso de pago
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-circle-check" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Saldadas Totalmente
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{metrics.completedCount}</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-shield-halved mr-1" /> Compromisos finalizados
            </span>
          </div>
        </div>
      </div>

      {/* Debts Grid */}
      {sortedDebts.length === 0 ? (
        <div className="fn-card p-10 text-center">
          <i className="fa-solid fa-hand-holding-dollar text-4xl mb-3 opacity-50 block" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-bold m-0">No tienes deudas ni compromisos registrados</p>
          <p className="text-xs mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>
            Registra lo que debes o lo que te deben para mantener tu control financiero intacto.
          </p>
          <button
            type="button"
            onClick={() => openQuickModal('debt')}
            className="fn-btn-primary px-5 py-2.5 text-sm"
          >
            <i className="fa-solid fa-plus-circle" /> Agregar Mi Primera Deuda
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedDebts.map((debt) => {
            const amount = parseFloat(debt.amount) || 0;
            const paid = parseFloat(debt.paidAmount) || 0;
            const remaining = Math.max(0, amount - paid);
            const percentage = amount > 0 ? Math.min(100, Math.round((paid / amount) * 100)) : 0;
            const isCompleted = debt.status === 'completed' || remaining <= 0;
            const isPayable = debt.type === 'payable';
            const isOverdue = !isCompleted && debt.dueDate && debt.dueDate < todayStr;

            return (
              <div
                key={debt.id}
                className={`fn-card p-5 flex flex-col justify-between gap-4 ${
                  isCompleted ? 'opacity-90 border-emerald-500/35' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-11 h-11 rounded-2xl flex items-center justify-center text-white text-base shrink-0 ${
                        isPayable
                          ? 'bg-gradient-to-br from-rose-500 to-red-600'
                          : 'bg-gradient-to-br from-emerald-500 to-teal-600'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          isPayable ? 'fa-hand-holding-hand' : 'fa-hand-holding-dollar'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-extrabold m-0 truncate">{debt.personOrEntity}</h4>
                      <span className="text-xs block truncate" style={{ color: 'var(--text-muted)' }}>
                        {isPayable ? 'Por Pagar (Debo)' : 'Por Cobrar (Me deben)'}
                        {debt.description ? ` · ${debt.description}` : ''}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                      isCompleted
                        ? 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                        : isOverdue
                        ? 'bg-rose-500/14 text-rose-600 dark:text-rose-400'
                        : isPayable
                        ? 'bg-orange-500/14 text-orange-600 dark:text-orange-400'
                        : 'bg-teal-500/14 text-teal-600 dark:text-teal-400'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        isCompleted
                          ? 'fa-circle-check'
                          : isOverdue
                          ? 'fa-triangle-exclamation'
                          : 'fa-clock'
                      }`}
                    />
                    {isCompleted ? 'Saldada' : isOverdue ? 'Vencida' : 'Pendiente'}
                  </span>
                </div>

                <div>
                  <div
                    className="grid grid-cols-3 gap-2 p-3 rounded-2xl border mb-3"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-glass)',
                    }}
                  >
                    <div>
                      <span className="text-[10px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>
                        Total
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold truncate block fn-money">
                        {formatCurrency(amount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>
                        Abonado
                      </span>
                      <span className="text-xs sm:text-sm font-extrabold text-emerald-600 dark:text-emerald-400 truncate block fn-money">
                        {formatCurrency(paid)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>
                        Restante
                      </span>
                      <span
                        className={`text-xs sm:text-sm font-extrabold truncate block fn-money ${
                          isCompleted
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isPayable
                            ? 'text-rose-500'
                            : 'text-teal-600 dark:text-teal-400'
                        }`}
                      >
                        {formatCurrency(remaining)}
                      </span>
                    </div>
                  </div>

                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden mb-2"
                    style={{ backgroundColor: 'var(--input-bg)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${percentage}%`,
                        background: isPayable
                          ? 'linear-gradient(90deg, #f97316, #ef4444)'
                          : 'linear-gradient(90deg, #10b981, #059669)',
                      }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs" style={{ color: 'var(--text-muted)' }}>
                    <span>
                      <i className="fa-regular fa-calendar mr-1" />
                      Vence:{' '}
                      <strong style={{ color: 'var(--text-main)' }}>
                        {debt.dueDate ? formatDisplayDate(debt.dueDate) : 'Sin fecha límite'}
                      </strong>
                    </span>
                    <span className="font-bold">{percentage}% Cubierto</span>
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex flex-wrap items-center gap-1.5"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  {!isCompleted ? (
                    <button
                      type="button"
                      onClick={() => openPayModal(debt)}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold text-white cursor-pointer inline-flex items-center justify-center gap-1.5 min-w-[125px] ${
                        isPayable
                          ? 'bg-rose-600 hover:bg-rose-700'
                          : 'bg-emerald-600 hover:bg-emerald-700'
                      }`}
                    >
                      <i
                        className={`fa-solid ${
                          isPayable ? 'fa-money-bill-transfer' : 'fa-hand-holding-dollar'
                        }`}
                      />
                      <span>{isPayable ? 'Pagar Deuda' : 'Cobrar / Abonar'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-emerald-500/14 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center gap-1.5"
                    >
                      <i className="fa-solid fa-circle-check" /> Completada
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleOpenHistory(debt)}
                    className="fn-btn-secondary py-2 px-3 text-xs"
                  >
                    <i className="fa-solid fa-clock-rotate-left" /> Historial
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuickModal('debt', debt)}
                    title="Editar"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                  >
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(debt)}
                    title="Eliminar"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-rose-500/15 text-rose-500 cursor-pointer text-xs"
                  >
                    <i className="fa-solid fa-trash" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pay / Collect Debt Modal */}
      <AccessibleModal
        open={Boolean(payDebt)}
        onClose={() => setPayDebt(null)}
        titleId="debt-pay-title"
        maxWidth="max-w-[490px]"
      >
        {payDebt && (
          <>
            <ModalHeader
              titleId="debt-pay-title"
              title={
                payDebt.type === 'payable'
                  ? 'Registrar Pago de Deuda'
                  : 'Registrar Cobro de Cuenta'
              }
              subtitle={payDebt.personOrEntity}
              icon={
                payDebt.type === 'payable'
                  ? 'fa-solid fa-hand-holding-dollar'
                  : 'fa-solid fa-hand-holding-hand'
              }
              iconGradient={
                payDebt.type === 'payable'
                  ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                  : 'linear-gradient(135deg, #10b981, #059669)'
              }
              onClose={() => setPayDebt(null)}
            />

            <form onSubmit={handlePaySubmit} className="p-5 sm:p-6 space-y-4">
              {/* Hero Amount Input */}
              <div
                className="rounded-2xl p-4 border text-center"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  borderColor: 'var(--border-control)',
                }}
              >
                <label
                  className="text-[11px] font-bold uppercase tracking-wider block mb-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Monto a {payDebt.type === 'payable' ? 'Pagar' : 'Cobrar'} / Abonar
                </label>
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className={`text-2xl font-extrabold ${
                      payDebt.type === 'payable' ? 'text-rose-500' : 'text-emerald-500'
                    }`}
                  >
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="bg-transparent border-0 outline-none text-center text-2xl sm:text-3xl font-extrabold w-44 fn-money"
                    style={{ color: 'var(--text-main)' }}
                  />
                </div>
                <p
                  className="text-xs font-bold mt-1 mb-0 fn-money"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {formatCurrency(Number(payAmount) || 0)}
                </p>
              </div>

              <div>
                <label
                  className="text-xs font-bold block mb-1.5"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <i className="fa-solid fa-building-columns mr-1.5" />
                  {payDebt.type === 'payable'
                    ? 'Pagar desde el Fondo / Cuenta'
                    : 'Ingresar al Fondo / Cuenta'}
                </label>
                <select
                  required
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
                  className="fn-select"
                >
                  {accounts.length === 0 ? (
                    <option value="">No hay fondos registrados (crea uno primero)</option>
                  ) : (
                    accounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({formatCurrency(getAccountBalance(acc.id))})
                      </option>
                    ))
                  )}
                </select>
                <small className="text-[11px] block mt-1" style={{ color: 'var(--text-muted)' }}>
                  {payDebt.type === 'payable'
                    ? 'El monto pagado se descontará de este fondo y quedará en tu historial.'
                    : 'El monto cobrado se sumará a este fondo y quedará en tu historial.'}
                </small>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Fecha de Pago
                  </label>
                  <input
                    type="date"
                    required
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="fn-input"
                  />
                </div>

                <div>
                  <label
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Descripción / Nota
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Abono mensual cuota #2"
                    value={payDesc}
                    onChange={(e) => setPayDesc(e.target.value)}
                    className="fn-input"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={paying}
                className="fn-btn-primary w-full py-3 text-sm inline-flex items-center justify-center gap-2"
              >
                <i className="fa-solid fa-circle-check" />
                {paying ? 'Procesando...' : 'Confirmar Operación'}
              </button>
            </form>
          </>
        )}
      </AccessibleModal>

      {/* Debt History Modal */}
      <AccessibleModal
        open={Boolean(historyDebt)}
        onClose={() => setHistoryDebt(null)}
        titleId="debt-history-title"
        maxWidth="max-w-[540px]"
      >
        {historyDebt && (
          <>
            <ModalHeader
              titleId="debt-history-title"
              title="Historial de Cuenta"
              subtitle={historyDebt.personOrEntity}
              icon="fa-solid fa-clock-rotate-left"
              iconGradient="linear-gradient(135deg, #0ea5e9, #2563eb)"
              onClose={() => setHistoryDebt(null)}
            />

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {loadingHistory ? (
                <p className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
                  Cargando historial de movimientos...
                </p>
              ) : historyList.length === 0 ? (
                <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-clock-rotate-left text-3xl mb-2 opacity-50 block" />
                  <p className="text-sm m-0">No hay abonos ni pagos registrados en este compromiso</p>
                </div>
              ) : (
                historyList.map((item) => {
                  const isPay = item.type === 'payment';
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl border"
                      style={{
                        backgroundColor: 'var(--input-bg)',
                        borderColor: 'var(--border-glass)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                            isPay
                              ? 'bg-rose-500/14 text-rose-500'
                              : 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          <i className={`fa-solid ${isPay ? 'fa-arrow-up' : 'fa-arrow-down'}`} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold block">
                            {isPay ? 'Pago / Abono Realizado' : 'Cobro / Abono Recibido'}
                          </span>
                          <span className="text-xs truncate block" style={{ color: 'var(--text-muted)' }}>
                            Fondo: <strong>{item.accountName || 'Fondo'}</strong>
                            {item.note ? ` · ${item.note}` : ''}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`text-sm font-extrabold block fn-money ${
                            isPay ? 'text-rose-500' : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        >
                          {isPay ? '-' : '+'}
                          {formatCurrency(item.amount)}
                        </span>
                        <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                          {formatDisplayDate(item.date)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}

