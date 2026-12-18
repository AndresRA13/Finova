import React, { useMemo, useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  formatCategory,
  formatMonthLabel,
  getCategoryMeta,
  getCurrentMonthStr,
} from '../../utils/finance';

export default function BudgetView() {
  const { budgets, transactions, formatCurrency, openQuickModal, deleteBudget } = useFinova();
  const { confirm } = useConfirm();
  const { showToast } = useToast();

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthStr());
  const [detailBudget, setDetailBudget] = useState(null);

  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month === selectedMonth),
    [budgets, selectedMonth]
  );

  const expensesThisMonth = useMemo(() => {
    return transactions
      .filter((t) => t.type === 'expense' && t.date?.startsWith(selectedMonth))
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
  }, [transactions, selectedMonth]);

  const totalBudget = useMemo(
    () => monthBudgets.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0),
    [monthBudgets]
  );

  const remaining = Math.max(0, totalBudget - expensesThisMonth);
  const rawPct = totalBudget > 0 ? (expensesThisMonth / totalBudget) * 100 : 0;
  const clampedPct = Math.min(100, rawPct);

  const progressGradient =
    rawPct > 90
      ? 'linear-gradient(90deg, #f43f5e 0%, #e11d48 100%)'
      : rawPct > 75
      ? 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)'
      : 'linear-gradient(90deg, #059669 0%, #10b981 100%)';

  const handleDelete = async (budget) => {
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: `¿Está seguro de que desea eliminar el presupuesto de "${formatCategory(budget.category)}"?`,
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteBudget(budget.id);
    if (detailBudget?.id === budget.id) setDetailBudget(null);
    showToast('Presupuesto eliminado exitosamente', 'success');
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Presupuesto</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Gestión de límites de gasto y control financiero mensual
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value || getCurrentMonthStr())}
            aria-label="Seleccionar mes de presupuesto"
            className="fn-input w-auto!"
          />
          <button
            type="button"
            onClick={() => openQuickModal('budget')}
            className="fn-btn-primary px-4 py-2.5 text-sm"
          >
            <i className="fa-solid fa-circle-plus" aria-hidden="true" />
            <span>Añadir Presupuesto</span>
          </button>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-wallet" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Presupuesto Mensual
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(monthBudgets.length > 0 ? totalBudget : 0)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-calendar-alt mr-1" /> Asignado total
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-rose-500/12 text-rose-500 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-arrow-trend-down" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Total Gastado
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(monthBudgets.length > 0 ? expensesThisMonth : 0)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-receipt mr-1" /> Consumo acumulado
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-vault" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Saldo Disponible
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(monthBudgets.length > 0 ? remaining : 0)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-shield-halved mr-1" /> Remanente libre
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-chart-pie" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-xs font-bold uppercase tracking-wider m-0 truncate" style={{ color: 'var(--text-muted)' }}>
                Uso del Presupuesto
              </p>
              <span
                className="px-2 py-0.5 rounded-full text-[11px] font-extrabold"
                style={{
                  backgroundColor: 'var(--accent-brand-dim)',
                  color: 'var(--brand-adaptive)',
                }}
              >
                {monthBudgets.length > 0 ? `${Math.round(clampedPct)}%` : '0%'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full overflow-hidden mb-1.5" style={{ backgroundColor: 'var(--input-bg)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${monthBudgets.length > 0 ? clampedPct : 0}%`,
                  background: progressGradient,
                }}
              />
            </div>
            <span className="text-[11px] block truncate" style={{ color: 'var(--text-muted)' }}>
              {monthBudgets.length === 0 ? (
                <>
                  <i className="fa-solid fa-circle-info mr-1" /> Sin presupuestos este mes
                </>
              ) : expensesThisMonth > totalBudget ? (
                <span className="text-rose-500 font-semibold">
                  <i className="fa-solid fa-circle-xmark mr-1" /> Excedido por{' '}
                  <span className="fn-money">{formatCurrency(expensesThisMonth - totalBudget)}</span>
                </span>
              ) : rawPct > 80 ? (
                <span className="text-amber-500 font-semibold">
                  <i className="fa-solid fa-triangle-exclamation mr-1" /> Cerca del límite global
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  <i className="fa-solid fa-circle-check mr-1" /> Presupuesto bajo control
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Budget Categories */}
      <div className="fn-card p-4 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base sm:text-lg font-extrabold m-0">Categorías de Presupuesto</h3>
          <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Distribución de límites y consumo por categoría para {formatMonthLabel(selectedMonth)}
          </p>
        </div>

        {monthBudgets.length === 0 ? (
          <div className="text-center py-10">
            <i className="fa-solid fa-wallet text-4xl mb-3 opacity-50 block" style={{ color: 'var(--text-muted)' }} />
            <p className="text-sm font-bold m-0">
              {budgets.length === 0
                ? 'No hay presupuestos registrados'
                : `No hay presupuestos definidos para ${formatMonthLabel(selectedMonth)}`}
            </p>
            <button
              type="button"
              onClick={() => openQuickModal('budget')}
              className="fn-btn-primary px-5 py-2.5 text-sm mt-4"
            >
              <i className="fa-solid fa-plus-circle" /> Añadir Presupuesto
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {monthBudgets.map((budget) => {
              const spent = transactions
                .filter(
                  (t) =>
                    t.type === 'expense' &&
                    t.category === budget.category &&
                    t.date?.startsWith(selectedMonth)
                )
                .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

              const budgetAmt = parseFloat(budget.amount) || 0;
              const rem = Math.max(0, budgetAmt - spent);
              const rawP = budgetAmt > 0 ? (spent / budgetAmt) * 100 : 0;
              const pct = Math.min(100, rawP);
              const isOverspent = spent > budgetAmt;
              const iconMeta = getCategoryMeta(budget.category);

              let statusBadge = {
                text: 'Saludable',
                icon: 'fa-circle-check',
                cls: 'bg-emerald-500/14 text-emerald-600 dark:text-emerald-400',
                bar: 'linear-gradient(90deg, #059669 0%, #10b981 100%)',
              };
              if (isOverspent) {
                statusBadge = {
                  text: 'Excedido',
                  icon: 'fa-triangle-exclamation',
                  cls: 'bg-rose-500/14 text-rose-600 dark:text-rose-400',
                  bar: 'linear-gradient(90deg, #f43f5e 0%, #e11d48 100%)',
                };
              } else if (rawP >= 80) {
                statusBadge = {
                  text: 'Precaución',
                  icon: 'fa-triangle-exclamation',
                  cls: 'bg-amber-500/16 text-amber-600 dark:text-amber-400',
                  bar: 'linear-gradient(90deg, #f97316 0%, #ea580c 100%)',
                };
              }

              return (
                <div
                  key={budget.id}
                  className="p-4 sm:p-5 rounded-2xl border flex flex-col justify-between gap-4"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-base"
                        style={{ backgroundColor: iconMeta.bg, color: iconMeta.color }}
                      >
                        <i className={`fa-solid ${iconMeta.icon}`} aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-sm font-extrabold m-0 truncate">
                          {formatCategory(budget.category)}
                        </h4>
                        <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {formatMonthLabel(budget.month)}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold inline-flex items-center gap-1 shrink-0 ${statusBadge.cls}`}
                    >
                      <i className={`fa-solid ${statusBadge.icon}`} aria-hidden="true" />
                      {statusBadge.text}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <div>
                        <span className="text-[11px] font-bold uppercase block" style={{ color: 'var(--text-muted)' }}>
                          Gastado
                        </span>
                        <span className="text-xl font-extrabold fn-money">{formatCurrency(spent)}</span>
                      </div>
                      <span className="text-xs font-semibold fn-money" style={{ color: 'var(--text-muted)' }}>
                        de {formatCurrency(budgetAmt)}
                      </span>
                    </div>

                    <div
                      className="w-full h-2.5 rounded-full overflow-hidden mb-2"
                      style={{ backgroundColor: 'var(--bg-panel)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%`, background: statusBadge.bar }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className={isOverspent ? 'text-rose-500' : ''} style={!isOverspent ? { color: 'var(--text-muted)' } : undefined}>
                        {isOverspent ? 'Excedido por: ' : 'Disponible: '}
                        <span className="fn-money">
                          {formatCurrency(isOverspent ? spent - budgetAmt : rem)}
                        </span>
                      </span>
                      <span style={{ color: 'var(--text-main)' }}>{Math.round(rawP)}%</span>
                    </div>
                  </div>

                  <div
                    className="pt-3 border-t flex items-center justify-end gap-1.5"
                    style={{ borderColor: 'var(--border-glass)' }}
                  >
                    <button
                      type="button"
                      onClick={() => setDetailBudget({ budget, spent, rem, pct })}
                      title="Ver Detalles"
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--hover-bg)] cursor-pointer text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <i className="fa-solid fa-eye" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openQuickModal('budget', budget)}
                      title="Editar"
                      className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                    >
                      <i className="fa-solid fa-pen" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(budget)}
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
      </div>

      {/* Budget Details Modal */}
      <AccessibleModal
        open={Boolean(detailBudget)}
        onClose={() => setDetailBudget(null)}
        titleId="budget-detail-title"
        maxWidth="max-w-[460px]"
      >
        {detailBudget && (
          <>
            <ModalHeader
              titleId="budget-detail-title"
              title="Detalles de Presupuesto"
              subtitle={formatMonthLabel(detailBudget.budget.month)}
              icon="fa-solid fa-chart-pie"
              iconGradient={
                detailBudget.pct > 90
                  ? 'linear-gradient(135deg, #f43f5e, #e11d48)'
                  : detailBudget.pct > 75
                  ? 'linear-gradient(135deg, #f97316, #ea580c)'
                  : 'linear-gradient(135deg, #10b981, #059669)'
              }
              onClose={() => setDetailBudget(null)}
            />
            <div className="p-5 sm:p-6 space-y-4 text-sm">
              {/* Hero Summary Box */}
              <div
                className="rounded-2xl p-4 border"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  borderColor: 'var(--border-control)',
                }}
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <div>
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Categoría
                    </span>
                    <span className="text-base font-extrabold">
                      {formatCategory(detailBudget.budget.category)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span
                      className="text-[11px] font-bold uppercase tracking-wider block"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Disponible
                    </span>
                    <span
                      className={`text-lg font-extrabold fn-money ${
                        detailBudget.rem < 0 ? 'text-rose-500' : 'text-emerald-500'
                      }`}
                    >
                      {formatCurrency(detailBudget.rem)}
                    </span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-bold mb-1.5">
                    <span style={{ color: 'var(--text-muted)' }}>Ejecución del límite</span>
                    <span>{Math.round(detailBudget.pct)}%</span>
                  </div>
                  <div
                    className="w-full h-2.5 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--hover-bg)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(0, detailBudget.pct))}%`,
                        background:
                          detailBudget.pct > 90
                            ? 'linear-gradient(90deg, #f43f5e, #e11d48)'
                            : detailBudget.pct > 75
                            ? 'linear-gradient(90deg, #f59e0b, #f97316)'
                            : 'linear-gradient(90deg, #10b981, #059669)',
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Detail Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  className="rounded-xl p-3 border"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider block mb-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Límite Total
                  </span>
                  <span className="text-sm font-extrabold fn-money">
                    {formatCurrency(detailBudget.budget.amount)}
                  </span>
                </div>
                <div
                  className="rounded-xl p-3 border"
                  style={{ borderColor: 'var(--border-glass)' }}
                >
                  <span
                    className="text-[11px] font-bold uppercase tracking-wider block mb-0.5"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Gastado
                  </span>
                  <span className="text-sm font-extrabold fn-money text-rose-500">
                    {formatCurrency(detailBudget.spent)}
                  </span>
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    const b = detailBudget.budget;
                    setDetailBudget(null);
                    openQuickModal('budget', b);
                  }}
                  className="fn-btn-primary flex-1 py-2.5 text-sm inline-flex items-center justify-center gap-2"
                >
                  <i className="fa-solid fa-pen-to-square" /> Editar
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(detailBudget.budget)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-rose-600 hover:bg-rose-700 cursor-pointer inline-flex items-center justify-center gap-2 transition"
                >
                  <i className="fa-solid fa-trash" /> Eliminar
                </button>
              </div>
            </div>
          </>
        )}
      </AccessibleModal>
    </div>
  );
}

