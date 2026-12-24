import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Chart from 'chart.js/auto';
import { useFinova } from '../../context/FinovaContext';
import { useTheme } from '../../context/ThemeContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  formatCategory,
  formatDisplayDate,
  getCategoryMeta,
  sortNewestFirst,
} from '../../utils/finance';
import AccountDebitCard from '../accounts/AccountDebitCard';

export default function DashboardView() {
  const navigate = useNavigate();
  const {
    transactions,
    accounts,
    loans,
    debts,
    stats,
    formatCurrency,
    getAccountBalance,
    openQuickModal,
    deleteTransaction,
  } = useFinova();
  const { isDark } = useTheme();
  const { confirm } = useConfirm();
  const { showToast } = useToast();

  const [liveClock, setLiveClock] = useState(() =>
    new Date().toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
  );

  useEffect(() => {
    const id = setInterval(() => {
      setLiveClock(
        new Date().toLocaleTimeString('es-CO', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const lineCanvasRef = useRef(null);
  const lineChartRef = useRef(null);
  const doughnutCanvasRef = useRef(null);
  const doughnutChartRef = useRef(null);

  // Line Chart: Accumulated Balance Trend
  const balanceSeries = useMemo(() => {
    const sorted = [...transactions].sort(
      (a, b) => new Date(a.date || a.timestamp) - new Date(b.date || b.timestamp)
    );
    let runningBalance = accounts.reduce((sum, acc) => sum + (parseFloat(acc.balance) || 0), 0);
    const labels = [];
    const data = [];

    sorted.forEach((t) => {
      const amt = parseFloat(t.amount) || 0;
      if (t.type === 'income') {
        runningBalance += amt;
      } else if (t.type === 'expense') {
        runningBalance -= amt;
      }
      data.push(runningBalance);
      labels.push(formatDisplayDate(t.date || t.timestamp));
    });

    return { labels, data };
  }, [transactions, accounts]);

  // Doughnut Chart: Expense Distribution by Category
  const categorySeries = useMemo(() => {
    const map = {};
    transactions
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const key = t.category || 'other';
        map[key] = (map[key] || 0) + (parseFloat(t.amount) || 0);
      });
    const keys = Object.keys(map);
    return {
      labels: keys.map((k) => formatCategory(k)),
      data: keys.map((k) => map[k]),
      colors: keys.map((k) => getCategoryMeta(k).color),
    };
  }, [transactions]);

  useEffect(() => {
    const canvas = lineCanvasRef.current;
    if (!canvas) return undefined;
    if (lineChartRef.current) {
      lineChartRef.current.destroy();
      lineChartRef.current = null;
    }

    const tickColor = isDark ? '#9ca3af' : '#64748b';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
    const titleColor = isDark ? '#f9fafb' : '#0a0a0a';

    lineChartRef.current = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels: balanceSeries.labels.length ? balanceSeries.labels : ['Sin movimientos'],
        datasets: [
          {
            label: 'Saldo Acumulado',
            data: balanceSeries.data.length ? balanceSeries.data : [stats.balance],
            borderColor: '#059669',
            backgroundColor: isDark ? 'rgba(16, 185, 129, 0.16)' : 'rgba(5, 150, 105, 0.12)',
            borderWidth: 3,
            pointRadius: 3,
            pointHoverRadius: 6,
            pointBackgroundColor: '#10b981',
            tension: 0.38,
            fill: true,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: {
            display: true,
            text: 'Tendencia de Saldo Acumulado',
            color: titleColor,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 14, weight: 'bold' },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => ` Saldo: ${formatCurrency(ctx.raw)}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: false,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              callback: (val) => formatCurrency(val),
            },
          },
          x: {
            grid: { display: false },
            ticks: { color: tickColor, maxRotation: 0, autoSkip: true, maxTicksLimit: 6 },
          },
        },
      },
    });

    return () => {
      if (lineChartRef.current) {
        lineChartRef.current.destroy();
        lineChartRef.current = null;
      }
    };
  }, [balanceSeries, stats.balance, isDark, formatCurrency]);

  useEffect(() => {
    const canvas = doughnutCanvasRef.current;
    if (!canvas) return undefined;
    if (doughnutChartRef.current) {
      doughnutChartRef.current.destroy();
      doughnutChartRef.current = null;
    }

    const tickColor = isDark ? '#9ca3af' : '#64748b';
    const titleColor = isDark ? '#f9fafb' : '#0a0a0a';
    const hasData = categorySeries.data.length > 0;

    doughnutChartRef.current = new Chart(canvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: hasData ? categorySeries.labels : ['Sin gastos registrados'],
        datasets: [
          {
            data: hasData ? categorySeries.data : [1],
            backgroundColor: hasData
              ? categorySeries.colors
              : [isDark ? 'rgba(255,255,255,0.08)' : '#e5e7eb'],
            borderWidth: 2,
            borderColor: isDark ? '#14171f' : '#ffffff',
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              color: tickColor,
              boxWidth: 11,
              padding: 12,
              font: { family: "'Plus Jakarta Sans', sans-serif", size: 11, weight: '600' },
            },
          },
          title: {
            display: true,
            text: 'Distribución de Gastos',
            color: titleColor,
            font: { family: "'Plus Jakarta Sans', sans-serif", size: 14, weight: 'bold' },
          },
          tooltip: {
            callbacks: {
              label: (ctx) =>
                hasData ? ` ${ctx.label}: ${formatCurrency(ctx.raw)}` : ' Sin gastos registrados',
            },
          },
        },
      },
    });

    return () => {
      if (doughnutChartRef.current) {
        doughnutChartRef.current.destroy();
        doughnutChartRef.current = null;
      }
    };
  }, [categorySeries, isDark, formatCurrency]);

  const recentTransactions = useMemo(() => sortNewestFirst(transactions).slice(0, 5), [transactions]);

  const handleDeleteTx = async (t) => {
    const label =
      t.type === 'transfer'
        ? 'esta transferencia'
        : t.type === 'income'
        ? 'este ingreso'
        : 'este gasto';
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: `¿Está seguro de que desea eliminar ${label}?`,
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteTransaction(t.id);
    showToast('Transacción eliminada exitosamente', 'success');
  };

  return (
    <div className="animate-fadeIn space-y-5 min-w-0">
      {/* Executive Hero Strip */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex justify-between items-center flex-wrap gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border"
              style={{
                backgroundColor: 'var(--accent-brand-dim)',
                color: 'var(--brand-adaptive)',
                borderColor: 'var(--accent-brand-ring)',
              }}
            >
              <i className="fa-solid fa-chart-line" aria-hidden="true" /> Finova · Finanzas Personales
            </span>
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border"
              style={{
                backgroundColor: isDark ? 'rgba(255,255,255,0.1)' : '#e5e7eb',
                color: isDark ? '#ffffff' : '#0a0a0a',
                borderColor: isDark ? 'rgba(255,255,255,0.18)' : '#d1d5db',
              }}
            >
              <i className="fa-regular fa-clock text-emerald-500" aria-hidden="true" /> {liveClock}
            </span>
          </div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Resumen General</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Monitoreo en tiempo real de tus fondos, ingresos, gastos, metas de ahorro y cartera.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-white text-xs font-bold shrink-0"
          style={{ backgroundColor: isDark ? '#059669' : '#0a0a0a' }}
        >
          <span className="pulse-dot" aria-hidden="true" />
          <span>
            <i className="fa-solid fa-signal mr-1" aria-hidden="true" /> Sincronizado en Vivo
          </span>
        </div>
      </div>

      {/* 4 Primary KPI Hero Cards (matching layout: 2 neutral gray cards + 2 vibrant emerald/forest cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-[18px]">
        <div
          className="rounded-[18px] p-5 sm:p-6 xl:p-4 2xl:p-5 flex justify-between items-start gap-2 border transition-transform hover:-translate-y-0.5 shadow-xs"
          style={{
            background: isDark ? '#1f2430' : 'var(--bg-kpi-gray)',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
          }}
        >
          <div className="min-w-0 flex-1">
            <span
              className="text-[13px] xl:text-xs font-bold block mb-2.5 xl:mb-2"
              style={{ color: isDark ? '#ffffff' : '#1f2937' }}
            >
              Saldo Total
            </span>
            <h3
              className="text-2xl sm:text-[28px] xl:text-[19px] 2xl:text-[22px] font-extrabold leading-tight mb-1.5 tracking-tight tabular-nums truncate xl:whitespace-nowrap fn-money"
              style={{ color: isDark ? '#ffffff' : '#0a0a0a' }}
            >
              {formatCurrency(stats.balance)}
            </h3>
            <span
              className="text-[11px] font-semibold inline-flex items-center gap-1.5"
              style={{ color: isDark ? '#a1a7b3' : '#374151' }}
            >
              <i className="fa-solid fa-building-columns" aria-hidden="true" /> Capital consolidado
            </span>
          </div>
          <div
            className="w-11 h-11 xl:w-9 xl:h-9 2xl:w-10 2xl:h-10 rounded-xl flex items-center justify-center text-lg xl:text-sm shrink-0"
            style={{
              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(10,10,10,0.08)',
              color: isDark ? '#ffffff' : '#0a0a0a',
            }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-wallet" />
          </div>
        </div>

        <div
          className="rounded-[18px] p-5 sm:p-6 xl:p-4 2xl:p-5 flex justify-between items-start gap-2 border transition-transform hover:-translate-y-0.5 shadow-xs"
          style={{
            background: isDark ? '#1f2430' : 'var(--bg-kpi-gray)',
            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.04)',
          }}
        >
          <div className="min-w-0 flex-1">
            <span
              className="text-[13px] xl:text-xs font-bold block mb-2.5 xl:mb-2"
              style={{ color: isDark ? '#ffffff' : '#1f2937' }}
            >
              Gastos Totales
            </span>
            <h3
              className="text-2xl sm:text-[28px] xl:text-[19px] 2xl:text-[22px] font-extrabold leading-tight mb-1.5 tracking-tight tabular-nums truncate xl:whitespace-nowrap fn-money"
              style={{ color: isDark ? '#ffffff' : '#0a0a0a' }}
            >
              {formatCurrency(stats.expenses)}
            </h3>
            <span
              className="text-[11px] font-semibold inline-flex items-center gap-1.5"
              style={{ color: isDark ? '#a1a7b3' : '#374151' }}
            >
              <i className="fa-solid fa-arrow-down text-rose-500" aria-hidden="true" /> Egresos acumulados
            </span>
          </div>
          <div
            className="w-11 h-11 xl:w-9 xl:h-9 2xl:w-10 2xl:h-10 rounded-xl flex items-center justify-center text-lg xl:text-sm shrink-0"
            style={{
              background: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(10,10,10,0.08)',
              color: isDark ? '#ffffff' : '#0a0a0a',
            }}
            aria-hidden="true"
          >
            <i className="fa-solid fa-money-bill-trend-up" />
          </div>
        </div>

        <div className="rounded-[18px] p-5 sm:p-6 xl:p-4 2xl:p-5 flex justify-between items-start gap-2 bg-[#059669] border border-[#059669] text-white transition-transform hover:-translate-y-0.5 shadow-xs">
          <div className="min-w-0 flex-1">
            <span className="text-[13px] xl:text-xs font-bold block mb-2.5 xl:mb-2 text-white">
              Ingresos Totales
            </span>
            <h3 className="text-2xl sm:text-[28px] xl:text-[19px] 2xl:text-[22px] font-extrabold leading-tight mb-1.5 tracking-tight text-white! tabular-nums truncate xl:whitespace-nowrap fn-money">
              {formatCurrency(stats.income)}
            </h3>
            <span className="text-[11px] font-semibold inline-flex items-center gap-1.5 text-white/95">
              <i className="fa-solid fa-arrow-up" aria-hidden="true" /> Entradas registradas
            </span>
          </div>
          <div
            className="w-11 h-11 xl:w-9 xl:h-9 2xl:w-10 2xl:h-10 rounded-xl flex items-center justify-center text-lg xl:text-sm shrink-0 bg-white/18 text-white"
            aria-hidden="true"
          >
            <i className="fa-solid fa-arrow-trend-up" />
          </div>
        </div>

        <div className="rounded-[18px] p-5 sm:p-6 xl:p-4 2xl:p-5 flex justify-between items-start gap-2 bg-[#064e3b] border border-[#064e3b] text-white transition-transform hover:-translate-y-0.5 shadow-xs">
          <div className="min-w-0 flex-1">
            <span className="text-[13px] xl:text-xs font-bold block mb-2.5 xl:mb-2 text-white">
              Tasa de Ahorro
            </span>
            <h3 className="text-2xl sm:text-[28px] xl:text-[19px] 2xl:text-[22px] font-extrabold leading-tight mb-1.5 tracking-tight text-white! tabular-nums truncate xl:whitespace-nowrap">
              {stats.savingsRate}%
            </h3>
            <span className="text-[11px] font-semibold inline-flex items-center gap-1.5 text-white/95">
              <i className="fa-solid fa-percent" aria-hidden="true" /> Retención neta de ingresos
            </span>
          </div>
          <div
            className="w-11 h-11 xl:w-9 xl:h-9 2xl:w-10 2xl:h-10 rounded-xl flex items-center justify-center text-lg xl:text-sm shrink-0 bg-white/16 text-white"
            aria-hidden="true"
          >
            <i className="fa-solid fa-piggy-bank" />
          </div>
        </div>
      </div>

      {/* Secondary Quick Financial Metrics */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        <button
          type="button"
          onClick={() => navigate('/savings')}
          className="fn-card px-3 py-3 sm:px-5 sm:py-4 xl:px-4 flex items-center gap-2.5 sm:gap-3 xl:gap-2.5 text-left cursor-pointer min-w-0 overflow-hidden"
        >
          <div
            className="w-9 h-9 sm:w-10 sm:h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center text-sm sm:text-base xl:text-sm shrink-0 bg-pink-500/12 text-pink-500"
            aria-hidden="true"
          >
            <i className="fa-solid fa-piggy-bank" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Total en Metas
            </p>
            <h4 className="text-sm sm:text-lg xl:text-[15px] 2xl:text-[17px] font-extrabold m-0 tabular-nums leading-tight truncate xl:whitespace-nowrap fn-money">
              {formatCurrency(stats.totalSavings)}
            </h4>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/loans')}
          className="fn-card px-3 py-3 sm:px-5 sm:py-4 xl:px-4 flex items-center gap-2.5 sm:gap-3 xl:gap-2.5 text-left cursor-pointer min-w-0 overflow-hidden"
        >
          <div
            className="w-9 h-9 sm:w-10 sm:h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center text-sm sm:text-base xl:text-sm shrink-0 bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          >
            <i className="fa-solid fa-file-invoice-dollar" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Préstamos x Cobrar
            </p>
            <h4 className="text-sm sm:text-lg xl:text-[15px] 2xl:text-[17px] font-extrabold m-0 tabular-nums leading-tight truncate xl:whitespace-nowrap fn-money">
              {formatCurrency(stats.totalLoansPending)}
            </h4>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/debts')}
          className="fn-card px-3 py-3 sm:px-5 sm:py-4 xl:px-4 flex items-center gap-2.5 sm:gap-3 xl:gap-2.5 text-left cursor-pointer min-w-0 overflow-hidden"
        >
          <div
            className="w-9 h-9 sm:w-10 sm:h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center text-sm sm:text-base xl:text-sm shrink-0 bg-rose-500/12 text-rose-500"
            aria-hidden="true"
          >
            <i className="fa-solid fa-hand-holding-dollar" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Deudas x Pagar
            </p>
            <h4 className="text-sm sm:text-lg xl:text-[15px] 2xl:text-[17px] font-extrabold m-0 tabular-nums leading-tight truncate xl:whitespace-nowrap fn-money">
              {formatCurrency(stats.totalDebtsPayable)}
            </h4>
          </div>
        </button>

        <button
          type="button"
          onClick={() => navigate('/accounts')}
          className="fn-card px-3 py-3 sm:px-5 sm:py-4 xl:px-4 flex items-center gap-2.5 sm:gap-3 xl:gap-2.5 text-left cursor-pointer min-w-0 overflow-hidden"
        >
          <div
            className="w-9 h-9 sm:w-10 sm:h-10 xl:w-9 xl:h-9 rounded-xl flex items-center justify-center text-sm sm:text-base xl:text-sm shrink-0 bg-[#0a0a0a] text-white"
            aria-hidden="true"
          >
            <i className="fa-solid fa-layer-group" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider mb-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
              Fondos Activos
            </p>
            <h4 className="text-sm sm:text-lg xl:text-[15px] 2xl:text-[17px] font-extrabold m-0 leading-tight truncate xl:whitespace-nowrap">
              {accounts.length} {accounts.length === 1 ? 'cuenta' : 'cuentas'} · {loans.length + debts.length} reg.
            </h4>
          </div>
        </button>
      </div>

      {/* Mis Fondos y Cuentas */}
      <div className="fn-card p-4 sm:p-6 min-w-0 overflow-hidden">
        <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
          <div className="flex items-center gap-2.5">
            <i
              className="fa-solid fa-building-columns text-lg"
              style={{ color: 'var(--brand-adaptive)' }}
              aria-hidden="true"
            />
            <h3 className="text-base sm:text-lg font-extrabold m-0">Mis Fondos y Cuentas</h3>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/accounts')}
              className="fn-btn-secondary px-3.5 py-2 text-xs"
            >
              Gestionar Fondos
            </button>
          </div>
        </div>

        {accounts.length === 0 ? (
          <div
            className="p-6 rounded-2xl border border-dashed text-center"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-control)' }}
          >
            <p className="text-sm m-0" style={{ color: 'var(--text-muted)' }}>
              No tienes fondos creados aún.{' '}
              <button
                type="button"
                onClick={() => openQuickModal('account')}
                className="font-bold underline cursor-pointer bg-transparent border-none"
                style={{ color: 'var(--brand-adaptive)' }}
              >
                + Crear mi primer fondo
              </button>
            </p>
          </div>
        ) : (
          <div className="flex overflow-x-auto snap-x snap-mandatory gap-3.5 pb-2 sm:grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 sm:overflow-visible sm:pb-0">
            {accounts.map((acc) => (
              <div key={acc.id} className="min-w-[250px] snap-start sm:min-w-0">
                <AccountDebitCard
                  compact
                  account={acc}
                  balance={getAccountBalance(acc.id)}
                  formatCurrency={formatCurrency}
                  onClick={() => navigate('/accounts')}
                />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 min-w-0">
        <div className="fn-card p-4 sm:p-5 h-[310px] sm:h-[340px] min-w-0 overflow-hidden">
          <canvas ref={lineCanvasRef} />
        </div>
        <div className="fn-card p-4 sm:p-5 h-[310px] sm:h-[340px] min-w-0 overflow-hidden">
          <canvas ref={doughnutCanvasRef} />
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="fn-card p-4 sm:p-6">
        <div className="flex items-center justify-between gap-3 mb-4">
          <h3 className="text-base sm:text-lg font-extrabold m-0">Transacciones Recientes</h3>
          <button
            type="button"
            onClick={() => openQuickModal('all-tx')}
            className="fn-btn-secondary px-3.5 py-2 text-xs"
          >
            Ver Todo
          </button>
        </div>

        {recentTransactions.length === 0 ? (
          <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-receipt text-3xl mb-2 opacity-60 block" aria-hidden="true" />
            <p className="text-sm font-semibold m-0">No hay transacciones aún</p>
            <p className="text-xs m-0 mt-1">Empieza añadiendo tu primer ingreso o gasto</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentTransactions.map((t) => {
              const isTransfer = t.type === 'transfer';
              const isIncome = t.type === 'income';
              const meta = getCategoryMeta(t.category);
              const account = accounts.find((a) => String(a.id) === String(t.accountId));
              const fromAcc = accounts.find((a) => String(a.id) === String(t.fromAccountId));
              const toAcc = accounts.find((a) => String(a.id) === String(t.toAccountId));

              return (
                <div
                  key={t.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-2xl border transition-colors hover:border-[var(--border-control)]"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm"
                      style={{
                        backgroundColor: isTransfer
                          ? 'rgba(139,92,246,0.14)'
                          : isIncome
                          ? 'rgba(5,150,105,0.14)'
                          : 'rgba(225,29,72,0.12)',
                        color: isTransfer ? '#8b5cf6' : isIncome ? '#059669' : '#e11d48',
                      }}
                    >
                      <i
                        className={`fa-solid ${isTransfer ? 'fa-arrows-rotate' : meta.icon}`}
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold truncate" style={{ color: 'var(--text-main)' }}>
                          {isTransfer
                            ? 'Transferencia'
                            : t.description || (isIncome ? 'Ingreso' : 'Gasto')}
                        </span>
                        {isTransfer ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/12 text-violet-600 dark:text-violet-300">
                            <i className="fa-solid fa-right-left mr-1" />
                            {fromAcc?.name || 'Origen'} ➔ {toAcc?.name || 'Destino'}
                          </span>
                        ) : (
                          account && (
                            <span
                              className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                              style={{
                                backgroundColor: 'var(--accent-brand-dim)',
                                color: 'var(--brand-adaptive)',
                              }}
                            >
                              <i className="fa-solid fa-building-columns mr-1" />
                              {account.name}
                            </span>
                          )
                        )}
                      </div>
                      <span className="text-xs block truncate" style={{ color: 'var(--text-muted)' }}>
                        {isTransfer ? t.description : formatCategory(t.category)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <div className="text-right">
                      <span
                        className={`text-sm font-extrabold block fn-money ${
                          isTransfer
                            ? 'text-violet-600 dark:text-violet-400'
                            : isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(t.amount)}
                      </span>
                      <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {formatDisplayDate(t.date)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openQuickModal('tx-details', t)}
                        title="Ver Detalles"
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-[var(--hover-bg)] cursor-pointer text-xs"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <i className="fa-solid fa-eye" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openQuickModal(isTransfer ? 'transfer' : t.type, t)}
                        title="Editar"
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                      >
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTx(t)}
                        title="Eliminar"
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-rose-500/15 text-rose-500 cursor-pointer text-xs"
                      >
                        <i className="fa-solid fa-trash" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

