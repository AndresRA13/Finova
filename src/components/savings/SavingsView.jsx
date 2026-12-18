import React, { useMemo, useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  formatDisplayDate,
  getLocalTodayStr,
  getSavingsIconMeta,
  sortNewestFirst,
} from '../../utils/finance';

export default function SavingsView() {
  const {
    savings,
    formatCurrency,
    openQuickModal,
    deleteSavingsGoal,
    addSavingsTransaction,
    fetchSavingsHistory,
  } = useFinova();
  const { confirm, showAlert } = useConfirm();
  const { showToast } = useToast();

  // Transaction modal state
  const [txGoal, setTxGoal] = useState(null);
  const [opType, setOpType] = useState('deposit');
  const [opAmount, setOpAmount] = useState('');
  const [opDesc, setOpDesc] = useState('');
  const [opDate, setOpDate] = useState(getLocalTodayStr());
  const [savingOp, setSavingOp] = useState(false);

  // History modal state
  const [historyGoal, setHistoryGoal] = useState(null);
  const [historyList, setHistoryList] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const metrics = useMemo(() => {
    let totalSaved = 0;
    let activeCount = 0;
    let completedCount = 0;
    let sumPct = 0;

    savings.forEach((g) => {
      const curr = parseFloat(g.currentAmount) || 0;
      const target = parseFloat(g.targetAmount) || 1;
      totalSaved += curr;
      const pct = Math.min(100, (curr / target) * 100);
      sumPct += pct;
      if (curr >= target) completedCount += 1;
      else activeCount += 1;
    });

    const overallProgress = savings.length > 0 ? Math.round(sumPct / savings.length) : 0;
    return { totalSaved, activeCount, completedCount, overallProgress };
  }, [savings]);

  const openOperationModal = (goal) => {
    setTxGoal(goal);
    setOpType('deposit');
    setOpAmount('');
    setOpDesc('');
    setOpDate(getLocalTodayStr());
  };

  const handleOperationSubmit = async (e) => {
    e.preventDefault();
    if (!txGoal) return;
    const val = parseFloat(opAmount);
    if (!val || val <= 0 || !opDate) {
      await showAlert({
        title: 'Error',
        text: 'Por favor ingresa un monto válido y una fecha.',
        icon: 'error',
      });
      return;
    }

    const currentAmount = parseFloat(txGoal.currentAmount) || 0;
    if (opType === 'withdraw' && val > currentAmount) {
      await showAlert({
        title: 'Saldo Insuficiente en la Meta',
        text: `Actualmente tienes ${formatCurrency(currentAmount)} en "${txGoal.name}". No puedes retirar ${formatCurrency(val)}.`,
        icon: 'warning',
      });
      return;
    }

    setSavingOp(true);
    try {
      const nextAmt = await addSavingsTransaction(txGoal, {
        opType,
        amount: val,
        description: opDesc,
        date: opDate,
      });
      const isReached = nextAmt >= (parseFloat(txGoal.targetAmount) || 0);
      showToast(
        opType === 'deposit'
          ? isReached
            ? `¡Meta "${txGoal.name}" alcanzada!`
            : `Has sumado ${formatCurrency(val)} a "${txGoal.name}"`
          : `Has retirado ${formatCurrency(val)} de "${txGoal.name}"`,
        'success'
      );
      setTxGoal(null);
    } catch (err) {
      await showAlert({ title: 'Error', text: err.message, icon: 'error' });
    } finally {
      setSavingOp(false);
    }
  };

  const handleOpenHistory = async (goal) => {
    setHistoryGoal(goal);
    setHistoryList([]);
    setLoadingHistory(true);
    try {
      const list = await fetchSavingsHistory(goal.id);
      setHistoryList(sortNewestFirst(list));
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDelete = async (goal) => {
    const ok = await confirm({
      title: `¿Eliminar "${goal.name}"?`,
      text: 'Se eliminará esta meta de ahorro y su historial de movimientos.',
      icon: 'warning',
      confirmText: 'Sí, eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteSavingsGoal(goal.id);
    showToast('Meta eliminada con éxito', 'success');
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Metas de Ahorro</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Planifica, ahorra y cumple tus proyectos financieros paso a paso
          </p>
        </div>

        <button
          type="button"
          onClick={() => openQuickModal('savings')}
          className="fn-btn-primary px-4 py-2.5 text-sm self-start sm:self-auto"
        >
          <i className="fa-solid fa-circle-plus" aria-hidden="true" />
          <span>Nueva Meta</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-pink-500/14 text-pink-500 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-piggy-bank" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Total Ahorrado
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(metrics.totalSaved)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-vault mr-1" /> Fondo acumulado
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-bullseye" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Metas Activas
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{metrics.activeCount}</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-clock mr-1" /> En desarrollo
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-trophy" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Metas Completadas
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{metrics.completedCount}</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-circle-check mr-1" /> Logrados
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-chart-line" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Progreso Global
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{metrics.overallProgress}%</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {metrics.completedCount > 0 && metrics.activeCount === 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  <i className="fa-solid fa-trophy mr-1" /> ¡Todas las metas logradas!
                </span>
              ) : metrics.overallProgress >= 75 ? (
                <span className="text-amber-500 font-semibold">
                  <i className="fa-solid fa-fire mr-1" /> Avance excelente
                </span>
              ) : metrics.overallProgress > 0 ? (
                <span style={{ color: 'var(--brand-adaptive)' }} className="font-semibold">
                  <i className="fa-solid fa-seedling mr-1" /> Creciendo constantemente
                </span>
              ) : (
                <>
                  <i className="fa-solid fa-bullseye mr-1" /> Sin progreso registrado
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Savings Grid */}
      {savings.length === 0 ? (
        <div className="fn-card p-10 text-center">
          <i className="fa-solid fa-piggy-bank text-4xl mb-3 opacity-50 block" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-bold m-0">No tienes metas de ahorro creadas aún</p>
          <p className="text-xs mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>
            Presiona &quot;Nueva Meta&quot; para guardar dinero para tu casamiento, moto, viaje o proyecto personal
          </p>
          <button
            type="button"
            onClick={() => openQuickModal('savings')}
            className="fn-btn-primary px-5 py-2.5 text-sm"
          >
            <i className="fa-solid fa-plus-circle" /> Crear Mi Primera Meta
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {savings.map((goal) => {
            const current = parseFloat(goal.currentAmount) || 0;
            const target = parseFloat(goal.targetAmount) || 1;
            const percentage = Math.min(100, Math.round((current / target) * 100));
            const isCompleted = current >= target;
            const remaining = Math.max(0, target - current);
            const iconMeta = getSavingsIconMeta(goal.categoryIcon);

            let badge = {
              text: 'En camino',
              icon: 'fa-bullseye',
              cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
              bar: 'linear-gradient(90deg, #059669 0%, #10b981 100%)',
            };
            if (isCompleted) {
              badge = {
                text: 'Logrado',
                icon: 'fa-circle-check',
                cls: 'bg-teal-500/14 text-teal-600 dark:text-teal-400',
                bar: 'linear-gradient(90deg, #10b981 0%, #14b8a6 100%)',
              };
            } else if (percentage >= 75) {
              badge = {
                text: '¡Casi lista!',
                icon: 'fa-fire',
                cls: 'bg-amber-500/16 text-amber-600 dark:text-amber-400',
                bar: 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)',
              };
            }

            return (
              <div
                key={goal.id}
                className={`fn-card p-5 flex flex-col justify-between gap-4 ${
                  isCompleted ? 'border-emerald-500/40' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg shrink-0"
                      style={{ backgroundColor: iconMeta.bg, color: iconMeta.color }}
                    >
                      <i className={`fa-solid ${iconMeta.icon}`} aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-base font-extrabold m-0 truncate">{goal.name}</h4>
                      <span className="text-xs block mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        {goal.targetDate ? (
                          <>
                            <i className="fa-regular fa-calendar mr-1" /> Meta:{' '}
                            {formatDisplayDate(goal.targetDate)}
                          </>
                        ) : (
                          <>
                            <i className="fa-solid fa-bullseye mr-1" /> Meta personal
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${badge.cls}`}
                  >
                    <i className={`fa-solid ${badge.icon}`} aria-hidden="true" />
                    {badge.text}
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-2">
                    <div>
                      <span className="text-[11px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>
                        Ahorrado
                      </span>
                      <span className="text-xl font-extrabold fn-money">{formatCurrency(current)}</span>
                    </div>
                    <span className="text-xs font-semibold fn-money" style={{ color: 'var(--text-muted)' }}>
                      de {formatCurrency(target)}
                    </span>
                  </div>

                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden mb-2"
                    style={{ backgroundColor: 'var(--input-bg)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${percentage}%`, background: badge.bar }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={isCompleted ? 'text-emerald-600 dark:text-emerald-400' : ''} style={!isCompleted ? { color: 'var(--text-muted)' } : undefined}>
                      {isCompleted ? (
                        '¡Objetivo de ahorro cumplido!'
                      ) : (
                        <>
                          Faltan: <span className="fn-money">{formatCurrency(remaining)}</span>
                        </>
                      )}
                    </span>
                    <span>{percentage}%</span>
                  </div>
                </div>

                <div
                  className="pt-3 border-t flex flex-wrap items-center gap-1.5"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <button
                    type="button"
                    onClick={() => openOperationModal(goal)}
                    className="fn-btn-primary flex-1 py-2 px-3 text-xs min-w-[125px]"
                  >
                    <i className="fa-solid fa-right-left" /> Abonar / Retirar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenHistory(goal)}
                    className="fn-btn-secondary py-2 px-3 text-xs"
                  >
                    <i className="fa-solid fa-clock-rotate-left" /> Historial
                  </button>
                  <button
                    type="button"
                    onClick={() => openQuickModal('savings', goal)}
                    title="Editar"
                    className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                  >
                    <i className="fa-solid fa-pen" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(goal)}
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

      {/* Deposit / Withdraw Modal */}
      <AccessibleModal
        open={Boolean(txGoal)}
        onClose={() => setTxGoal(null)}
        titleId="savings-tx-title"
        maxWidth="max-w-[480px]"
      >
        {txGoal && (
          <>
            <ModalHeader
              titleId="savings-tx-title"
              title={opType === 'deposit' ? 'Depositar / Abonar a Meta' : 'Retirar de Meta'}
              subtitle={txGoal.name}
              icon={
                opType === 'deposit'
                  ? 'fa-solid fa-piggy-bank'
                  : 'fa-solid fa-money-bill-transfer'
              }
              iconGradient={
                opType === 'deposit'
                  ? 'linear-gradient(135deg, #10b981, #059669)'
                  : 'linear-gradient(135deg, #f97316, #ea580c)'
              }
              onClose={() => setTxGoal(null)}
            />
            <form onSubmit={handleOperationSubmit} className="p-5 sm:p-6 space-y-4">
              {/* Segmented Operation Type */}
              <div>
                <label
                  className="text-xs font-bold block mb-2"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Tipo de Operación
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOpType('deposit')}
                    className="py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
                    style={
                      opType === 'deposit'
                        ? {
                            backgroundColor: 'rgba(16, 185, 129, 0.14)',
                            borderColor: '#10b981',
                            color: '#10b981',
                          }
                        : {
                            backgroundColor: 'var(--input-bg)',
                            borderColor: 'var(--border-control)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <i className="fa-solid fa-arrow-down" />
                    Depositar / Abonar
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpType('withdraw')}
                    className="py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all"
                    style={
                      opType === 'withdraw'
                        ? {
                            backgroundColor: 'rgba(249, 115, 22, 0.14)',
                            borderColor: '#f97316',
                            color: '#f97316',
                          }
                        : {
                            backgroundColor: 'var(--input-bg)',
                            borderColor: 'var(--border-control)',
                            color: 'var(--text-muted)',
                          }
                    }
                  >
                    <i className="fa-solid fa-arrow-up" />
                    Retirar Dinero
                  </button>
                </div>
              </div>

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
                  Monto de la Operación
                </label>
                <div className="flex items-center justify-center gap-1.5">
                  <span
                    className={`text-2xl font-extrabold ${
                      opType === 'deposit' ? 'text-emerald-500' : 'text-orange-500'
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
                    value={opAmount}
                    onChange={(e) => setOpAmount(e.target.value)}
                    className="bg-transparent border-0 outline-none text-center text-2xl sm:text-3xl font-extrabold w-44 fn-money"
                    style={{ color: 'var(--text-main)' }}
                  />
                </div>
                <p
                  className="text-xs font-bold mt-1 mb-0 fn-money"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {formatCurrency(Number(opAmount) || 0)}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    className="text-xs font-bold block mb-1.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Fecha
                  </label>
                  <input
                    type="date"
                    required
                    value={opDate}
                    onChange={(e) => setOpDate(e.target.value)}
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
                    placeholder="Ej. Ahorro quincenal"
                    value={opDesc}
                    onChange={(e) => setOpDesc(e.target.value)}
                    className="fn-input"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingOp}
                className="fn-btn-primary w-full py-3 text-sm inline-flex items-center justify-center gap-2"
              >
                <i className="fa-solid fa-circle-check" />
                {savingOp ? 'Procesando...' : 'Confirmar Operación'}
              </button>
            </form>
          </>
        )}
      </AccessibleModal>

      {/* Savings History Modal */}
      <AccessibleModal
        open={Boolean(historyGoal)}
        onClose={() => setHistoryGoal(null)}
        titleId="savings-history-title"
        maxWidth="max-w-[540px]"
      >
        {historyGoal && (
          <>
            <ModalHeader
              titleId="savings-history-title"
              title="Historial de Meta"
              subtitle={historyGoal.name}
              icon="fa-solid fa-clock-rotate-left"
              iconGradient="linear-gradient(135deg, #10b981, #0d9488)"
              onClose={() => setHistoryGoal(null)}
            />

            <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
              {loadingHistory ? (
                <p className="text-center py-8 text-sm" style={{ color: 'var(--text-muted)' }}>
                  Cargando historial...
                </p>
              ) : historyList.length === 0 ? (
                <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
                  <i className="fa-solid fa-clock-rotate-left text-3xl mb-2 opacity-50 block" />
                  <p className="text-sm m-0">No hay movimientos registrados en esta meta</p>
                </div>
              ) : (
                historyList.map((item) => {
                  const isDeposit = item.type === 'deposit';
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
                            isDeposit
                              ? 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/14 text-rose-500'
                          }`}
                        >
                          <i className={`fa-solid ${isDeposit ? 'fa-arrow-down' : 'fa-arrow-up'}`} />
                        </div>
                        <div className="min-w-0">
                          <span className="text-xs font-bold block">
                            {isDeposit ? 'Abono / Depósito' : 'Retiro / Sustracción'}
                          </span>
                          <span className="text-xs truncate block" style={{ color: 'var(--text-muted)' }}>
                            {item.description}
                          </span>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <span
                          className={`text-sm font-extrabold block fn-money ${
                            isDeposit
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-500'
                          }`}
                        >
                          {isDeposit ? '+' : '-'}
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

