import React, { useMemo, useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  computeLoanMetrics,
  formatDisplayDate,
  getLoanHistoryTypeMeta,
  getLoanPaymentParts,
  getLocalTodayStr,
  sortNewestFirst,
} from '../../utils/finance';

export default function LoansView() {
  const {
    loans,
    accounts,
    formatCurrency,
    getAccountBalance,
    openQuickModal,
    deleteLoan,
    accrueOneMonthManual,
    commitLoanPayment,
    fetchLoanHistory,
    editLoanHistoryItem,
    deleteLoanHistoryItem,
  } = useFinova();
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();

  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Loan Payment Modal State
  const [payLoan, setPayLoan] = useState(null);
  const [payType, setPayType] = useState('interest');
  const [payAmount, setPayAmount] = useState('');
  const [payAccountId, setPayAccountId] = useState('');
  const [payDate, setPayDate] = useState(getLocalTodayStr());
  const [payNote, setPayNote] = useState('');
  const [paying, setPaying] = useState(false);

  // Loan History Modal State
  const [historyLoan, setHistoryLoan] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Edit History Item Modal State
  const [editingHistItem, setEditingHistItem] = useState(null);
  const [histDate, setHistDate] = useState('');
  const [histNote, setHistNote] = useState('');
  const [histAmount, setHistAmount] = useState('');
  const [histInterestPart, setHistInterestPart] = useState('');
  const [histPrincipalPart, setHistPrincipalPart] = useState('');
  const [savingHist, setSavingHist] = useState(false);

  const summary = useMemo(() => {
    let totalPrincipalPending = 0;
    let totalInterestPending = 0;
    let totalInterestPaid = 0;
    let activeCount = 0;
    let completedCount = 0;

    loans.forEach((loan) => {
      const m = computeLoanMetrics(loan);
      totalInterestPaid += m.interestPaid;
      if (m.isCompleted) {
        completedCount += 1;
      } else {
        activeCount += 1;
        totalPrincipalPending += m.principalRemaining;
        totalInterestPending += m.interestRemaining;
      }
    });

    return {
      totalPrincipalPending,
      totalInterestPending,
      totalInterestPaid,
      activeCount,
      completedCount,
    };
  }, [loans]);

  const filteredLoans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortNewestFirst(loans).filter((loan) => {
      const m = computeLoanMetrics(loan);
      if (q && !(loan.borrowerName || '').toLowerCase().includes(q)) return false;
      if (filter === 'active') return !m.isCompleted;
      if (filter === 'overdue') return !m.isCompleted && m.interestRemaining > 0;
      if (filter === 'completed') return m.isCompleted;
      return true;
    });
  }, [loans, filter, search]);

  const handleDeleteLoan = async (loan) => {
    const ok = await confirm({
      title: `¿Eliminar préstamo de "${loan.borrowerName}"?`,
      text: 'Se eliminará este préstamo y todo su historial de pagos e intereses.',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteLoan(loan.id);
    showToast('Préstamo eliminado correctamente', 'success');
  };

  const handleManualAccrue = async (loan) => {
    const m = computeLoanMetrics(loan);
    const ok = await confirm({
      title: '¿Acumular 1 mes de interés?',
      text: `Se sumarán ${formatCurrency(m.monthlyInterest)} a los intereses por cobrar de ${loan.borrowerName}.`,
      icon: 'question',
      confirmText: 'Sí, sumar 1 mes',
      cancelText: 'Cancelar',
    });
    if (!ok) return;
    await accrueOneMonthManual(loan);
    showToast(`Se agregó ${formatCurrency(m.monthlyInterest)} a intereses pendientes`, 'success');
  };

  const openPayModal = (loan) => {
    const m = computeLoanMetrics(loan);
    const defaultType = m.interestRemaining > 0 ? 'interest' : 'principal';
    setPayLoan(loan);
    setPayType(defaultType);
    if (defaultType === 'interest') {
      setPayAmount(
        String(m.interestRemaining > 0 ? Math.min(m.monthlyInterest, m.interestRemaining) : m.monthlyInterest)
      );
    } else {
      setPayAmount(m.principalRemaining > 0 ? String(m.principalRemaining) : '');
    }
    setPayAccountId('');
    setPayDate(getLocalTodayStr());
    setPayNote('');
  };

  const handlePayTypeChange = (nextType) => {
    setPayType(nextType);
    if (!payLoan) return;
    const m = computeLoanMetrics(payLoan);
    if (nextType === 'interest') {
      setPayAmount(
        String(m.interestRemaining > 0 ? Math.min(m.monthlyInterest, m.interestRemaining) : m.monthlyInterest)
      );
    } else if (nextType === 'principal') {
      setPayAmount(m.principalRemaining > 0 ? String(m.principalRemaining) : '');
    } else {
      setPayAmount(String(m.totalRemaining));
    }
  };

  const handlePaySubmit = async (e) => {
    e.preventDefault();
    if (!payLoan) return;
    const m = computeLoanMetrics(payLoan);
    const amt = parseFloat(payAmount);
    if (!amt || amt <= 0) {
      await showAlert({ title: 'Error', text: 'Ingresa un monto válido mayor a 0.', icon: 'error' });
      return;
    }

    if (payType === 'principal' && amt > m.principalRemaining) {
      await showAlert({
        title: 'Monto excede el capital pendiente',
        text: `El capital pendiente es de ${formatCurrency(m.principalRemaining)}. Si deseas pagar capital e intereses juntos, usa "Pago Total".`,
        icon: 'warning',
      });
      return;
    }

    if (payType === 'interest' && amt > m.interestRemaining) {
      if (m.interestRemaining <= 0) {
        await showAlert({
          title: 'Sin intereses pendientes',
          text: 'Este préstamo está al día en intereses. Usa "+1 Mes" si deseas cobrar un nuevo mes adelantado o selecciona "Abono al Capital".',
          icon: 'info',
        });
        return;
      }

      const okSplit = await confirm({
        title: 'Monto excede los intereses pendientes',
        text: `Los intereses acumulados pendientes son ${formatCurrency(m.interestRemaining)}. ¿Deseas registrar únicamente ${formatCurrency(m.interestRemaining)} en intereses y abonar el excedente (${formatCurrency(amt - m.interestRemaining)}) al capital?`,
        icon: 'question',
        confirmText: 'Sí, aplicar excedente a capital',
        cancelText: 'Ajustar monto',
      });
      if (!okSplit) return;

      const excess = Math.round((amt - m.interestRemaining) * 100) / 100;
      if (excess > m.principalRemaining) {
        await showAlert({
          title: 'Excede el total',
          text: 'El monto supera incluso el total del préstamo.',
          icon: 'error',
        });
        return;
      }

      setPaying(true);
      try {
        const res = await commitLoanPayment({
          loan: payLoan,
          payType: 'split',
          totalPaid: amt,
          addInterestPaid: m.interestRemaining,
          addPrincipalPaid: excess,
          accountId: payAccountId,
          payDate,
          payNote,
        });
        showToast(
          res?.isCompleted ? '¡Préstamo Saldado Totalmente!' : 'Pago mixto registrado',
          'success'
        );
        setPayLoan(null);
      } finally {
        setPaying(false);
      }
      return;
    }

    let addInterestPaid = 0;
    let addPrincipalPaid = 0;
    if (payType === 'interest') addInterestPaid = amt;
    else if (payType === 'principal') addPrincipalPaid = amt;
    else {
      addInterestPaid = m.interestRemaining;
      addPrincipalPaid = m.principalRemaining;
    }

    setPaying(true);
    try {
      const res = await commitLoanPayment({
        loan: payLoan,
        payType,
        totalPaid: amt,
        addInterestPaid,
        addPrincipalPaid,
        accountId: payAccountId,
        payDate,
        payNote,
      });
      showToast(
        res?.isCompleted
          ? `¡Préstamo de ${payLoan.borrowerName} saldado totalmente!`
          : `Pago de ${formatCurrency(amt)} registrado`,
        'success'
      );
      setPayLoan(null);
    } catch (err) {
      await showAlert({ title: 'Error', text: err.message, icon: 'error' });
    } finally {
      setPaying(false);
    }
  };

  const refreshLoanHistory = async (loan) => {
    setLoadingHistory(true);
    try {
      const list = await fetchLoanHistory(loan.id);
      setHistoryList(sortNewestFirst(list));
    } finally {
      setLoadingHistory(false);
    }
  };

  const openHistoryModal = async (loan) => {
    setHistoryLoan(loan);
    setHistoryList([]);
    await refreshLoanHistory(loan);
  };

  const openEditHistModal = (item) => {
    const parts = getLoanPaymentParts(item);
    setEditingHistItem(item);
    setHistDate(item.date || getLocalTodayStr());
    setHistNote(item.note || '');
    setHistAmount(String(item.amount || 0));
    setHistInterestPart(String(parts.interestPart));
    setHistPrincipalPart(String(parts.principalPart));
  };

  const handleSaveEditedHist = async (e) => {
    e.preventDefault();
    if (!historyLoan || !editingHistItem) return;
    const latestLoan = loans.find((l) => l.id === historyLoan.id) || historyLoan;
    const parts = getLoanPaymentParts(editingHistItem);
    const isInitial =
      editingHistItem.type === 'loan_created' || editingHistItem.type === 'legacy_import';
    const isSplit =
      editingHistItem.type === 'full_payment' && parts.interestPart > 0 && parts.principalPart > 0;

    if (!isInitial && !isSplit && (!(parseFloat(histAmount) > 0))) {
      await showAlert({
        title: 'Error',
        text: 'Ingresa un monto válido mayor a 0.',
        icon: 'error',
      });
      return;
    }

    if (
      isSplit &&
      (parseFloat(histInterestPart) || 0) + (parseFloat(histPrincipalPart) || 0) <= 0
    ) {
      await showAlert({
        title: 'Error',
        text: 'El monto total debe ser mayor a 0.',
        icon: 'error',
      });
      return;
    }

    setSavingHist(true);
    try {
      await editLoanHistoryItem({
        loan: latestLoan,
        item: editingHistItem,
        newDate: histDate,
        newNote: histNote,
        newAmount: parseFloat(histAmount) || 0,
        newInterestPart: parseFloat(histInterestPart) || 0,
        newPrincipalPart: parseFloat(histPrincipalPart) || 0,
      });
      showToast('Movimiento actualizado', 'success');
      setEditingHistItem(null);
      await refreshLoanHistory(latestLoan);
    } catch (err) {
      await showAlert({ title: 'Error', text: err.message, icon: 'warning' });
    } finally {
      setSavingHist(false);
    }
  };

  const handleDeleteHistItem = async (item) => {
    if (!historyLoan) return;
    const latestLoan = loans.find((l) => l.id === historyLoan.id) || historyLoan;
    const meta = getLoanHistoryTypeMeta(item.type);
    const isInitial = item.type === 'loan_created' || item.type === 'legacy_import';

    const ok = await confirm({
      title: `¿Eliminar "${meta.typeText}"?`,
      text: isInitial
        ? 'Solo se eliminará este registro del historial (el préstamo seguirá existiendo).'
        : `Se revertirá este movimiento de ${formatCurrency(item.amount)} y se ajustará el saldo del préstamo${item.transactionId ? ' y de tu fondo vinculado' : ''}.`,
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;

    await deleteLoanHistoryItem(latestLoan, item);
    showToast('Movimiento eliminado y saldos ajustados', 'success');
    await refreshLoanHistory(latestLoan);
  };

  const payLoanMetrics = payLoan ? computeLoanMetrics(payLoan) : null;

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Préstamos Personales</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Administra capital prestado, intereses mensuales acumulables, abonos y préstamos previos
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickModal('loan')}
          className="fn-btn-primary px-4 py-2.5 text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-circle-plus" aria-hidden="true" />
          <span>Nuevo Préstamo</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-sack-dollar" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Capital por Cobrar
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(summary.totalPrincipalPending)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-coins mr-1" /> Capital prestado pendiente
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-rose-500/14 text-rose-500 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-percent" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Intereses Pendientes
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 text-rose-600 dark:text-rose-400 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(summary.totalInterestPending)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-calendar-xmark mr-1" /> Acumulados por cobrar
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-hand-holding-dollar" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Intereses Cobrados
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(summary.totalInterestPaid)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-chart-line mr-1" /> Ganancia recaudada
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-file-invoice-dollar" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Préstamos Activos
            </p>
            <h3 className="text-2xl xl:text-[18px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight">
              {summary.activeCount}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-circle-check mr-1" /> {summary.completedCount} saldado(s)
            </span>
          </div>
        </div>
      </div>

      {/* Filter Pills + Search */}
      <div className="fn-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'active', label: 'Activos' },
            { id: 'overdue', label: 'Con Interés Pendiente' },
            { id: 'completed', label: 'Saldados' },
          ].map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilter(pill.id)}
              className={`fn-tab-btn ${filter === pill.id ? 'active' : ''}`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-[290px]">
          <i
            className="fa-solid fa-magnifying-glass text-xs absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre del deudor..."
            className="fn-input pl-9!"
          />
        </div>
      </div>

      {/* Loans Grid */}
      {loans.length === 0 ? (
        <div className="fn-card p-10 text-center">
          <i className="fa-solid fa-file-invoice-dollar text-4xl mb-3 opacity-50 block" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-bold m-0">No tienes préstamos personales registrados</p>
          <p className="text-xs mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>
            Registra un préstamo nuevo o uno previo sin digitalizar con sus meses de intereses pendientes.
          </p>
          <button
            type="button"
            onClick={() => openQuickModal('loan')}
            className="fn-btn-primary px-5 py-2.5 text-sm"
          >
            <i className="fa-solid fa-plus-circle" /> Registrar Primer Préstamo
          </button>
        </div>
      ) : filteredLoans.length === 0 ? (
        <div className="fn-card p-10 text-center" style={{ color: 'var(--text-muted)' }}>
          <i className="fa-solid fa-filter text-3xl mb-2 opacity-50 block" />
          <p className="text-sm font-semibold m-0">
            No hay préstamos que coincidan con el filtro seleccionado
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filteredLoans.map((loan) => {
            const m = computeLoanMetrics(loan);
            const principalPct =
              m.principal > 0 ? Math.min(100, Math.round((m.principalPaid / m.principal) * 100)) : 0;
            const hasOverdueInterest = !m.isCompleted && m.interestRemaining > 0;

            let rateDesc;
            if (loan.interestMode === 'per_million') {
              rateDesc = `${formatCurrency(loan.perMillionRate || 0)}/millón ➔ ${formatCurrency(m.monthlyInterest)}/mes`;
            } else if (loan.interestMode === 'fixed') {
              rateDesc = `${formatCurrency(m.monthlyInterest)}/mes (Fijo)`;
            } else {
              rateDesc = `${loan.interestRate || 0}%/mes (${formatCurrency(m.monthlyInterest)})`;
            }

            return (
              <div
                key={loan.id}
                className={`fn-card p-5 flex flex-col justify-between gap-3.5 ${
                  m.isCompleted ? 'border-emerald-500/35' : hasOverdueInterest ? 'border-amber-500/40' : ''
                }`}
              >
                {/* Top Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-11 h-11 rounded-2xl flex items-center justify-center text-white text-lg shrink-0 shadow-sm"
                      style={{
                        background: m.isCompleted
                          ? 'linear-gradient(135deg, #10b981, #059669)'
                          : hasOverdueInterest
                          ? 'linear-gradient(135deg, #f59e0b, #ef4444)'
                          : 'linear-gradient(135deg, #0ea5e9, #059669)',
                      }}
                    >
                      <i
                        className={`fa-solid ${m.isCompleted ? 'fa-circle-check' : 'fa-user-tie'}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-extrabold m-0 truncate">{loan.borrowerName}</h4>
                      <span className="text-xs block truncate" style={{ color: 'var(--text-muted)' }}>
                        Interés: {rateDesc}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${
                      m.isCompleted
                        ? 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                        : hasOverdueInterest
                        ? 'bg-rose-500/14 text-rose-600 dark:text-rose-400 border border-rose-500/30'
                        : 'bg-teal-500/14 text-teal-600 dark:text-teal-400'
                    }`}
                  >
                    <i
                      className={`fa-solid ${
                        m.isCompleted
                          ? 'fa-circle-check'
                          : hasOverdueInterest
                          ? 'fa-circle-exclamation'
                          : 'fa-check'
                      }`}
                    />
                    {m.isCompleted
                      ? 'Saldado'
                      : hasOverdueInterest
                      ? m.unpaidMonthsApprox === 1
                        ? '1 mes pendiente'
                        : `${m.unpaidMonthsApprox} meses pend.`
                      : 'Al día'}
                  </span>
                </div>

                {/* Capital + Interest Blocks */}
                <div className="space-y-2.5">
                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{
                      backgroundColor: 'var(--input-bg)',
                      borderColor: 'var(--border-glass)',
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                      <span>
                        <i className="fa-solid fa-coins mr-1" /> Capital del Préstamo
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-black/5 dark:bg-white/10 normal-case">
                        {principalPct}% pagado
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                          Prestado
                        </span>
                        <span className="text-xs lg:text-[13px] font-extrabold block tabular-nums whitespace-nowrap fn-money">
                          {formatCurrency(m.principal)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                          Abonado
                        </span>
                        <span className="text-xs lg:text-[13px] font-extrabold text-emerald-600 dark:text-emerald-400 block tabular-nums whitespace-nowrap fn-money">
                          {formatCurrency(m.principalPaid)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                          Pendiente
                        </span>
                        <span className="text-xs lg:text-[13px] font-extrabold text-teal-600 dark:text-teal-400 block tabular-nums whitespace-nowrap fn-money">
                          {formatCurrency(m.principalRemaining)}
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full overflow-hidden mt-2.5 bg-black/10 dark:bg-white/10">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${principalPct}%`,
                          background: 'linear-gradient(90deg, #10b981, #059669)',
                        }}
                      />
                    </div>
                  </div>

                  <div
                    className="p-3.5 rounded-2xl border"
                    style={{
                      backgroundColor: 'rgba(245, 158, 11, 0.08)',
                      borderColor: 'rgba(245, 158, 11, 0.28)',
                    }}
                  >
                    <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: 'var(--text-muted)' }}>
                      <span>
                        <i className="fa-solid fa-percent mr-1" /> Intereses ({m.accruedMonths} mes
                        {m.accruedMonths === 1 ? '' : 'es'} acum.)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg normal-case font-bold ${
                          m.interestRemaining > 0
                            ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                            : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        }`}
                      >
                        {m.interestRemaining > 0 ? 'Por cobrar' : 'Al día'}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                          Acumulados
                        </span>
                        <span className="text-xs lg:text-[13px] font-extrabold block tabular-nums whitespace-nowrap fn-money">
                          {formatCurrency(m.accruedInterest)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                          Pagados
                        </span>
                        <span className="text-xs lg:text-[13px] font-extrabold text-emerald-600 dark:text-emerald-400 block tabular-nums whitespace-nowrap fn-money">
                          {formatCurrency(m.interestPaid)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <span className="text-[10px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                          Pendientes
                        </span>
                        <span className="text-xs lg:text-[13px] font-extrabold text-rose-600 dark:text-rose-400 block tabular-nums whitespace-nowrap fn-money">
                          {formatCurrency(m.interestRemaining)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Total Highlight */}
                  <div
                    className="px-3.5 py-2.5 rounded-xl border flex items-center justify-between gap-2"
                    style={{
                      backgroundColor: 'var(--accent-brand-dim)',
                      borderColor: 'var(--accent-brand-ring)',
                    }}
                  >
                    <span className="text-xs font-bold">Total General por Cobrar</span>
                    <span
                      className="text-base font-extrabold fn-money"
                      style={{ color: 'var(--brand-adaptive)' }}
                    >
                      {formatCurrency(m.totalRemaining)}
                    </span>
                  </div>
                </div>

                {loan.notes && (
                  <p className="text-xs italic m-0" style={{ color: 'var(--text-muted)' }}>
                    <i className="fa-solid fa-note-sticky mr-1.5" />
                    {loan.notes}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                  <span>
                    <i className="fa-regular fa-calendar mr-1" /> Inicio:{' '}
                    <strong style={{ color: 'var(--text-main)' }}>
                      {formatDisplayDate(loan.startDate)}
                    </strong>
                  </span>
                  <span>
                    <i className="fa-regular fa-clock mr-1" />
                    {m.isCompleted ? (
                      'Préstamo finalizado'
                    ) : (
                      <>
                        Próx. cobro:{' '}
                        <strong style={{ color: 'var(--text-main)' }}>
                          {formatDisplayDate(loan.nextBillingDate)}
                        </strong>
                      </>
                    )}
                  </span>
                </div>

                {/* Actions */}
                <div
                  className="pt-3 border-t flex flex-wrap items-center gap-1.5"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  {!m.isCompleted ? (
                    <>
                      <button
                        type="button"
                        onClick={() => openPayModal(loan)}
                        className="fn-btn-primary flex-1 py-2 px-3 text-xs min-w-[130px]"
                      >
                        <i className="fa-solid fa-hand-holding-dollar" /> Registrar Pago
                      </button>
                      {m.principalRemaining > 0 && (
                        <button
                          type="button"
                          onClick={() => handleManualAccrue(loan)}
                          title="Sumar manualmente 1 mes de interés"
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 hover:bg-amber-500/25 cursor-pointer"
                        >
                          <i className="fa-solid fa-calendar-plus mr-1" /> +1 Mes
                        </button>
                      )}
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex-1 py-2 px-3 rounded-xl text-xs font-bold bg-emerald-500/14 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center gap-1.5"
                    >
                      <i className="fa-solid fa-circle-check" /> Saldado
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => openHistoryModal(loan)}
                    title="Ver Historial"
                    className="fn-btn-secondary py-2 px-3 text-xs"
                  >
                    <i className="fa-solid fa-clock-rotate-left" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuickModal('loan', loan)}
                    title="Editar Préstamo"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                  >
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteLoan(loan)}
                    title="Eliminar Préstamo"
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

      {/* Loan Payment Modal */}
      <AccessibleModal
        open={Boolean(payLoan)}
        onClose={() => setPayLoan(null)}
        titleId="loan-pay-title"
        maxWidth="max-w-[520px]"
      >
        {payLoan && payLoanMetrics && (
          <>
            <ModalHeader
              titleId="loan-pay-title"
              title="Registrar Pago de Préstamo"
              subtitle={payLoan.borrowerName}
              icon="fa-solid fa-hand-holding-dollar"
              iconGradient="linear-gradient(135deg, #10b981, #059669)"
              onClose={() => setPayLoan(null)}
            />

            <form onSubmit={handlePaySubmit} className="p-5 sm:p-6 space-y-4 overflow-y-auto">
              <div
                className="grid grid-cols-3 gap-2.5 p-3.5 rounded-2xl border"
                style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
              >
                <div>
                  <span className="text-[11px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                    Capital Pendiente
                  </span>
                  <strong className="text-xs sm:text-sm fn-money">
                    {formatCurrency(payLoanMetrics.principalRemaining)}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                    Intereses Pendientes
                  </span>
                  <strong className="text-xs sm:text-sm text-rose-500 fn-money">
                    {formatCurrency(payLoanMetrics.interestRemaining)}
                  </strong>
                </div>
                <div>
                  <span className="text-[11px] font-semibold block" style={{ color: 'var(--text-muted)' }}>
                    Total Liquidación
                  </span>
                  <strong className="text-xs sm:text-sm fn-money" style={{ color: 'var(--brand-adaptive)' }}>
                    {formatCurrency(payLoanMetrics.totalRemaining)}
                  </strong>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold block mb-2" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-tags mr-1.5" /> ¿Qué está pagando el deudor?
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: 'interest', label: 'Intereses', icon: 'fa-percent' },
                    { value: 'principal', label: 'Capital', icon: 'fa-coins' },
                    { value: 'full', label: 'Liquidar', icon: 'fa-check-double' },
                  ].map((opt) => {
                    const active = payType === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => handlePayTypeChange(opt.value)}
                        className="py-2.5 px-2 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--accent-brand-dim)',
                                borderColor: 'var(--accent-brand-ring)',
                                color: 'var(--brand-adaptive)',
                              }
                            : {
                                backgroundColor: 'var(--input-bg)',
                                borderColor: 'var(--border-control)',
                                color: 'var(--text-muted)',
                              }
                        }
                      >
                        <i className={`fa-solid ${opt.icon} text-[11px]`} />
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Fill Buttons */}
              <div className="flex flex-wrap gap-2">
                {payType === 'interest' && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPayAmount(String(payLoanMetrics.monthlyInterest))}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--accent-brand-dim)',
                        borderColor: 'var(--accent-brand-ring)',
                        color: 'var(--brand-adaptive)',
                      }}
                    >
                      1 Mes ({formatCurrency(payLoanMetrics.monthlyInterest)})
                    </button>
                    {payLoanMetrics.interestRemaining > 0 && (
                      <button
                        type="button"
                        onClick={() => setPayAmount(String(payLoanMetrics.interestRemaining))}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition hover:opacity-90"
                        style={{
                          backgroundColor: 'var(--accent-brand-dim)',
                          borderColor: 'var(--accent-brand-ring)',
                          color: 'var(--brand-adaptive)',
                        }}
                      >
                        Todos los intereses ({formatCurrency(payLoanMetrics.interestRemaining)})
                      </button>
                    )}
                  </>
                )}
                {payType === 'principal' && payLoanMetrics.principalRemaining > 0 && (
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(payLoanMetrics.principalRemaining))}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-brand-dim)',
                      borderColor: 'var(--accent-brand-ring)',
                      color: 'var(--brand-adaptive)',
                    }}
                  >
                    Todo el capital ({formatCurrency(payLoanMetrics.principalRemaining)})
                  </button>
                )}
                {payType === 'full' && (
                  <button
                    type="button"
                    onClick={() => setPayAmount(String(payLoanMetrics.totalRemaining))}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer transition hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--accent-brand-dim)',
                      borderColor: 'var(--accent-brand-ring)',
                      color: 'var(--brand-adaptive)',
                    }}
                  >
                    Liquidación total ({formatCurrency(payLoanMetrics.totalRemaining)})
                  </button>
                )}
              </div>

              {/* Hero Amount Box */}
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
                  Monto Pagado
                </label>
                <div className="flex items-center justify-center gap-1.5">
                  <span className="text-2xl font-extrabold text-emerald-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="0"
                    readOnly={payType === 'full'}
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
                <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-building-columns mr-1.5" /> Ingresar Dinero a un Fondo (Opcional)
                </label>
                <select
                  value={payAccountId}
                  onChange={(e) => setPayAccountId(e.target.value)}
                  className="fn-select"
                >
                  <option value="">No vincular a fondo (solo control en Préstamos)</option>
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} ({formatCurrency(getAccountBalance(acc.id))})
                    </option>
                  ))}
                </select>
                <small className="text-[11px] block mt-1" style={{ color: 'var(--text-muted)' }}>
                  Si seleccionas un fondo, el pago sumará saldo a esa cuenta y se registrará como ingreso.
                </small>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Fecha del Pago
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
                  <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                    Nota / Comprobante
                  </label>
                  <input
                    type="text"
                    placeholder="Ej. Pago por Nequi"
                    value={payNote}
                    onChange={(e) => setPayNote(e.target.value)}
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
                {paying ? 'Registrando...' : 'Confirmar Pago'}
              </button>
            </form>
          </>
        )}
      </AccessibleModal>

      {/* Loan History Modal */}
      <AccessibleModal
        open={Boolean(historyLoan)}
        onClose={() => setHistoryLoan(null)}
        titleId="loan-history-title"
        maxWidth="max-w-[600px]"
      >
        {historyLoan && (
          <>
            <ModalHeader
              titleId="loan-history-title"
              title="Historial del Préstamo"
              subtitle={historyLoan.borrowerName}
              icon="fa-solid fa-clock-rotate-left"
              iconGradient="linear-gradient(135deg, #10b981, #0d9488)"
              onClose={() => setHistoryLoan(null)}
            />

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {loadingHistory ? (
                <p className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
                  Cargando historial del préstamo...
                </p>
              ) : historyList.length === 0 ? (
                <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-clock-rotate-left text-3xl mb-2 opacity-50 block" />
                  <p className="text-sm m-0">No hay movimientos registrados para este préstamo</p>
                </div>
              ) : (
                historyList.map((item) => {
                  const meta = getLoanHistoryTypeMeta(item.type);
                  const accountInfo = item.accountName ? `Fondo: ${item.accountName}` : '';
                  const noteInfo = item.note ? `${accountInfo ? ' · ' : ''}${item.note}` : '';

                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 rounded-2xl border"
                      style={{
                        backgroundColor: 'var(--input-bg)',
                        borderColor: 'var(--border-glass)',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm shrink-0 ${
                            meta.tone === 'income'
                              ? 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                              : meta.tone === 'expense'
                              ? 'bg-rose-500/14 text-rose-500'
                              : 'bg-violet-500/14 text-violet-500'
                          }`}
                        >
                          <i className={`fa-solid ${meta.icon}`} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold block">{meta.typeText}</span>
                          <span className="text-xs block truncate" style={{ color: 'var(--text-muted)' }}>
                            {accountInfo}
                            {noteInfo}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 ml-auto">
                        <div className="text-right">
                          <span
                            className={`text-sm font-extrabold block fn-money ${
                              meta.tone === 'income'
                                ? 'text-emerald-600 dark:text-emerald-400'
                                : meta.tone === 'expense'
                                ? 'text-rose-500'
                                : ''
                            }`}
                          >
                            {meta.prefix}
                            {formatCurrency(item.amount)}
                          </span>
                          <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                            {formatDisplayDate(item.date)}
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditHistModal(item)}
                            title="Editar movimiento"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                          >
                            <i className="fa-solid fa-pen" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteHistItem(item)}
                            title="Eliminar movimiento"
                            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-rose-500/15 text-rose-500 cursor-pointer text-xs"
                          >
                            <i className="fa-solid fa-trash" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        )}
      </AccessibleModal>

      {/* Edit Loan History Item Modal */}
      <AccessibleModal
        open={Boolean(editingHistItem)}
        onClose={() => setEditingHistItem(null)}
        titleId="loan-hist-edit-title"
        maxWidth="max-w-[460px]"
        zIndex="z-[2200]"
      >
        {editingHistItem && (
          <>
            <ModalHeader
              titleId="loan-hist-edit-title"
              title="Editar Movimiento"
              subtitle="Ajuste en historial del préstamo"
              icon="fa-solid fa-pen-to-square"
              iconGradient="linear-gradient(135deg, #10b981, #059669)"
              onClose={() => setEditingHistItem(null)}
            />

            <form onSubmit={handleSaveEditedHist} className="p-5 space-y-4">
              <div
                className="p-3 rounded-xl border text-xs font-bold flex items-center gap-2"
                style={{
                  backgroundColor: 'var(--accent-brand-dim)',
                  borderColor: 'var(--accent-brand-ring)',
                  color: 'var(--brand-adaptive)',
                }}
              >
                <i className="fa-solid fa-tag" />
                <span>{getLoanHistoryTypeMeta(editingHistItem.type).typeText}</span>
              </div>

              {(() => {
                const isInitial =
                  editingHistItem.type === 'loan_created' ||
                  editingHistItem.type === 'legacy_import';
                const parts = getLoanPaymentParts(editingHistItem);
                const isSplit =
                  editingHistItem.type === 'full_payment' &&
                  parts.interestPart > 0 &&
                  parts.principalPart > 0;

                if (isInitial) return null;
                if (isSplit) {
                  return (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Parte a Intereses ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={histInterestPart}
                          onChange={(e) => setHistInterestPart(e.target.value)}
                          className="fn-input"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                          Parte a Capital ($)
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={histPrincipalPart}
                          onChange={(e) => setHistPrincipalPart(e.target.value)}
                          className="fn-input"
                        />
                      </div>
                    </div>
                  );
                }

                return (
                  <div>
                    <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                      Monto ($)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={histAmount}
                      onChange={(e) => setHistAmount(e.target.value)}
                      className="fn-input"
                    />
                  </div>
                );
              })()}

              <div>
                <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Fecha
                </label>
                <input
                  type="date"
                  required
                  value={histDate}
                  onChange={(e) => setHistDate(e.target.value)}
                  className="fn-input"
                />
              </div>

              <div>
                <label className="text-xs font-bold block mb-1.5" style={{ color: 'var(--text-muted)' }}>
                  Nota / Descripción
                </label>
                <input
                  type="text"
                  placeholder="Ej. Pago mes de marzo"
                  value={histNote}
                  onChange={(e) => setHistNote(e.target.value)}
                  className="fn-input"
                />
              </div>

              <button type="submit" disabled={savingHist} className="fn-btn-primary w-full py-3 text-sm">
                <i className="fa-solid fa-floppy-disk" />
                {savingHist ? 'Guardando...' : 'Guardar Cambios'}
              </button>
            </form>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}

