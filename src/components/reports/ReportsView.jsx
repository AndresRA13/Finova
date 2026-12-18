import React, { useMemo, useState, useRef, useEffect } from 'react';
import Chart from 'chart.js/auto';
import { useFinova } from '../../context/FinovaContext';
import { useTheme } from '../../context/ThemeContext';
import {
  formatCategory,
  getAccountTypeMeta,
  getCategoryMeta,
} from '../../utils/finance';
import { downloadExcelWorkbook } from '../../utils/exportData';

export default function ReportsView() {
  const { transactions, accounts, formatCurrency, getAccountBalance } = useFinova();
  const { isDark } = useTheme();

  const [period, setPeriod] = useState('month');
  const [focus, setFocus] = useState('summary');

  const barCanvasRef = useRef(null);
  const barChartRef = useRef(null);
  const pieCanvasRef = useRef(null);
  const pieChartRef = useRef(null);

  const reportData = useMemo(() => {
    const now = new Date();
    let filtered = [...transactions];

    if (period === 'week') {
      const oneWeekAgo = new Date(now);
      oneWeekAgo.setDate(now.getDate() - 7);
      filtered = filtered.filter((t) => new Date(t.date || t.timestamp) >= oneWeekAgo);
    } else if (period === 'month') {
      const currentMonthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      filtered = filtered.filter((t) => (t.date || '').startsWith(currentMonthStr));
    } else if (period === 'quarter') {
      const ninetyDaysAgo = new Date(now);
      ninetyDaysAgo.setDate(now.getDate() - 90);
      filtered = filtered.filter((t) => new Date(t.date || t.timestamp) >= ninetyDaysAgo);
    } else if (period === 'year') {
      const currentYearStr = String(now.getFullYear());
      filtered = filtered.filter((t) => (t.date || '').startsWith(currentYearStr));
    }

    const periodIncome = filtered
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const periodExpenses = filtered
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const netSavings = periodIncome - periodExpenses;
    const savingRate = periodIncome > 0 ? (netSavings / periodIncome) * 100 : 0;

    const expenseByCategory = {};
    filtered
      .filter((t) => t.type === 'expense')
      .forEach((t) => {
        const key = t.category || 'other';
        expenseByCategory[key] = (expenseByCategory[key] || 0) + (parseFloat(t.amount) || 0);
      });

    const sortedCategories = Object.keys(expenseByCategory).sort(
      (a, b) => expenseByCategory[b] - expenseByCategory[a]
    );

    const totalCapital = accounts.reduce(
      (sum, acc) => sum + Math.max(0, getAccountBalance(acc.id)),
      0
    );

    return {
      filtered,
      periodIncome,
      periodExpenses,
      netSavings,
      savingRate,
      expenseByCategory,
      sortedCategories,
      totalCapital,
    };
  }, [transactions, accounts, period, getAccountBalance]);

  useEffect(() => {
    const canvas = barCanvasRef.current;
    if (!canvas) return undefined;
    if (barChartRef.current) {
      barChartRef.current.destroy();
      barChartRef.current = null;
    }

    const tickColor = isDark ? '#9ca3af' : '#64748b';
    const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';

    let labels = ['Ingresos', 'Gastos', 'Ahorro Neto'];
    let data = [
      reportData.periodIncome,
      reportData.periodExpenses,
      Math.max(0, reportData.netSavings),
    ];
    let colors = ['#059669', '#e11d48', '#0d9488'];

    if (focus === 'expenses') {
      labels = ['Gastos'];
      data = [reportData.periodExpenses];
      colors = ['#e11d48'];
    } else if (focus === 'income') {
      labels = ['Ingresos'];
      data = [reportData.periodIncome];
      colors = ['#059669'];
    }

    barChartRef.current = new Chart(canvas.getContext('2d'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Monto del Periodo',
            data,
            backgroundColor: colors,
            borderRadius: 10,
            borderSkipped: false,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${ctx.label}: ${formatCurrency(ctx.raw)}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: gridColor },
            ticks: {
              color: tickColor,
              callback: (val) => formatCurrency(val),
            },
          },
          x: {
            grid: { display: false },
            ticks: { color: tickColor },
          },
        },
      },
    });

    return () => {
      if (barChartRef.current) {
        barChartRef.current.destroy();
        barChartRef.current = null;
      }
    };
  }, [reportData, focus, isDark, formatCurrency]);

  useEffect(() => {
    const canvas = pieCanvasRef.current;
    if (!canvas) return undefined;
    if (pieChartRef.current) {
      pieChartRef.current.destroy();
      pieChartRef.current = null;
    }

    const tickColor = isDark ? '#9ca3af' : '#64748b';
    const hasData = reportData.sortedCategories.length > 0;

    pieChartRef.current = new Chart(canvas.getContext('2d'), {
      type: 'doughnut',
      data: {
        labels: hasData
          ? reportData.sortedCategories.map((c) => formatCategory(c))
          : ['Sin gastos'],
        datasets: [
          {
            data: hasData
              ? reportData.sortedCategories.map((c) => reportData.expenseByCategory[c])
              : [1],
            backgroundColor: hasData
              ? reportData.sortedCategories.map((c) => getCategoryMeta(c).color)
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
        cutout: '65%',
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
          tooltip: {
            callbacks: {
              label: (ctx) =>
                hasData ? ` ${ctx.label}: ${formatCurrency(ctx.raw)}` : ' Sin gastos en el periodo',
            },
          },
        },
      },
    });

    return () => {
      if (pieChartRef.current) {
        pieChartRef.current.destroy();
        pieChartRef.current = null;
      }
    };
  }, [reportData, isDark, formatCurrency]);

  const handleExportExcel = () => {
    downloadExcelWorkbook(`Finova_Reporte_${period}.xls`, [
      {
        name: 'Resumen',
        headers: ['Métrica', 'Valor'],
        rows: [
          ['Ingresos del Periodo', reportData.periodIncome],
          ['Gastos del Periodo', reportData.periodExpenses],
          ['Ahorro Neto', reportData.netSavings],
          ['Tasa de Ahorro (%)', Math.max(0, Math.round(reportData.savingRate))],
        ],
      },
      {
        name: 'Movimientos',
        headers: ['Fecha', 'Tipo', 'Categoría', 'Descripción', 'Monto'],
        rows: reportData.filtered.map((t) => [
          t.date || '',
          t.type || '',
          formatCategory(t.category || 'other'),
          t.description || '',
          Number(t.amount || 0),
        ]),
      },
    ]);
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">Estadísticas y Reportes</h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Análisis financiero detallado y tendencias de consumo
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap no-print">
          <button
            type="button"
            onClick={handleExportExcel}
            className="fn-btn-secondary px-4 py-2 text-xs"
          >
            <i className="fa-solid fa-file-excel text-emerald-600" aria-hidden="true" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="fn-btn-primary px-4 py-2 text-xs"
          >
            <i className="fa-solid fa-print" aria-hidden="true" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="fn-card p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 no-print">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-calendar-days mr-1.5" /> Periodo
          </label>
          <select value={period} onChange={(e) => setPeriod(e.target.value)} className="fn-select">
            <option value="week">Última Semana</option>
            <option value="month">Mes Actual</option>
            <option value="quarter">Trimestre (90 días)</option>
            <option value="year">Año Actual</option>
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-chart-simple mr-1.5" /> Enfoque
          </label>
          <select value={focus} onChange={(e) => setFocus(e.target.value)} className="fn-select">
            <option value="summary">Resumen General</option>
            <option value="expenses">Solo Gastos</option>
            <option value="income">Solo Ingresos</option>
          </select>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-arrow-trend-up" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Ingresos del Periodo
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 text-emerald-600 dark:text-emerald-400 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(reportData.periodIncome)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-money-bill-trend-up mr-1" /> Entradas recibidas
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-rose-500/14 text-rose-500 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-arrow-trend-down" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Gastos del Periodo
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 text-rose-600 dark:text-rose-400 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(reportData.periodExpenses)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-credit-card mr-1" /> Egresos totales
            </span>
          </div>
        </div>

        <div className="fn-card p-5 xl:p-4 2xl:p-5 flex items-center gap-4 xl:gap-3">
          <div className="w-12 h-12 xl:w-10 xl:h-10 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl xl:text-base shrink-0">
            <i className="fa-solid fa-vault" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs xl:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Ahorro Neto
            </p>
            <h3 className="text-2xl xl:text-[17px] 2xl:text-[20px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(reportData.netSavings)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              {reportData.netSavings >= 0 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  <i className="fa-solid fa-piggy-bank mr-1" /> Excedente disponible
                </span>
              ) : (
                <span className="text-rose-500 font-semibold">
                  <i className="fa-solid fa-triangle-exclamation mr-1" /> Déficit del periodo
                </span>
              )}
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-chart-pie" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Tasa de Ahorro
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">
              {Math.max(0, Math.round(reportData.savingRate))}%
            </h3>
            <span className="text-[11px]">
              {reportData.savingRate >= 30 ? (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  <i className="fa-solid fa-circle-check mr-1" /> Excelente ahorro
                </span>
              ) : reportData.savingRate >= 15 ? (
                <span className="text-teal-600 dark:text-teal-400 font-semibold">
                  <i className="fa-solid fa-circle-check mr-1" /> Buen margen
                </span>
              ) : reportData.savingRate > 0 ? (
                <span className="text-amber-500 font-semibold">
                  <i className="fa-solid fa-triangle-exclamation mr-1" /> Ahorro ajustado
                </span>
              ) : (
                <span className="text-rose-500 font-semibold">
                  <i className="fa-solid fa-circle-xmark mr-1" /> Sin margen de ahorro
                </span>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="fn-card p-5">
          <h3 className="text-base font-extrabold m-0">Balance de Ingresos vs Gastos</h3>
          <p className="text-xs m-0 mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>
            Comparativa gráfica de flujo del periodo
          </p>
          <div className="h-[260px]">
            <canvas ref={barCanvasRef} />
          </div>
        </div>

        <div className="fn-card p-5">
          <h3 className="text-base font-extrabold m-0">Distribución por Categoría</h3>
          <p className="text-xs m-0 mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>
            Proporción de consumo en categorías
          </p>
          <div className="h-[260px]">
            <canvas ref={pieCanvasRef} />
          </div>
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        <div className="fn-card p-5">
          <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
            <i className="fa-solid fa-fire text-orange-500" aria-hidden="true" />
            Mayores Categorías de Gasto
          </h3>
          <p className="text-xs m-0 mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>
            Categorías donde más has destinado dinero en este periodo
          </p>

          {reportData.sortedCategories.length === 0 ? (
            <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-chart-pie text-3xl mb-2 opacity-50 block" />
              <p className="text-sm m-0">No hay gastos suficientes para generar desglose</p>
            </div>
          ) : (
            <div className="space-y-3">
              {reportData.sortedCategories.slice(0, 6).map((cat) => {
                const amt = reportData.expenseByCategory[cat];
                const pct =
                  reportData.periodExpenses > 0
                    ? Math.round((amt / reportData.periodExpenses) * 100)
                    : 0;
                const meta = getCategoryMeta(cat);

                return (
                  <div key={cat} className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm"
                      style={{ backgroundColor: meta.bg, color: meta.color }}
                    >
                      <i className={`fa-solid ${meta.icon}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span className="truncate">{formatCategory(cat)}</span>
                        <span className="fn-money">{formatCurrency(amt)}</span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--input-bg)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-extrabold w-10 text-right shrink-0">{pct}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="fn-card p-5">
          <h3 className="text-base font-extrabold m-0 flex items-center gap-2">
            <i
              className="fa-solid fa-building-columns"
              style={{ color: 'var(--brand-adaptive)' }}
              aria-hidden="true"
            />
            Distribución de Capital por Fondo
          </h3>
          <p className="text-xs m-0 mt-0.5 mb-4" style={{ color: 'var(--text-muted)' }}>
            Estado actual de saldos acumulados por cada una de tus cuentas
          </p>

          {accounts.length === 0 ? (
            <div className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-wallet text-3xl mb-2 opacity-50 block" />
              <p className="text-sm m-0">No hay fondos registrados para mostrar distribución</p>
            </div>
          ) : (
            <div className="space-y-3">
              {accounts.map((acc) => {
                const bal = getAccountBalance(acc.id);
                const posBal = Math.max(0, bal);
                const pct =
                  reportData.totalCapital > 0
                    ? Math.round((posBal / reportData.totalCapital) * 100)
                    : 0;
                const typeMeta = getAccountTypeMeta(acc.type);
                const bgStyle = acc.color || '#059669';

                return (
                  <div key={acc.id} className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0 text-sm"
                      style={{ backgroundColor: bgStyle }}
                    >
                      <i className={`fa-solid ${typeMeta.icon}`} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span className="truncate">{acc.name}</span>
                        <span className={`fn-money ${bal < 0 ? 'text-rose-500' : ''}`}>
                          {formatCurrency(bal)}
                        </span>
                      </div>
                      <div
                        className="w-full h-2 rounded-full overflow-hidden"
                        style={{ backgroundColor: 'var(--input-bg)' }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${pct}%`, backgroundColor: bgStyle }}
                        />
                      </div>
                    </div>
                    <span className="text-xs font-extrabold w-10 text-right shrink-0">{pct}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

