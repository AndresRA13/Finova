import React, { useMemo, useState } from 'react';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatCategory,
  formatDisplayDate,
  getCategoryMeta,
  getCategorySynonyms,
  normalizeText,
  sortNewestFirst,
} from '../../utils/finance';

export default function TransactionListView({ mode = 'expense' }) {
  const { transactions, accounts, formatCurrency, openQuickModal, deleteTransaction } = useFinova();
  const { confirm } = useConfirm();
  const { showToast } = useToast();

  const isIncome = mode === 'income';
  const categories = isIncome ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');

  const filteredList = useMemo(() => {
    let list = transactions.filter((t) => t.type === mode);

    if (categoryFilter) {
      list = list.filter((t) => t.category === categoryFilter);
    }

    if (monthFilter) {
      list = list.filter((t) => t.date && t.date.startsWith(monthFilter));
    }

    const normalizedQuery = normalizeText(searchQuery);
    const searchTokens = normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : [];
    if (searchTokens.length > 0) {
      list = list.filter((t) => {
        const descNorm = normalizeText(t.description || t.name || t.title || t.note || '');
        const catKeyNorm = normalizeText(t.category || '');
        const catFormattedNorm = normalizeText(formatCategory(t.category));
        const synonymsNorm = getCategorySynonyms(t.category)
          .map((s) => normalizeText(s))
          .join(' ');
        const amountRawNorm = normalizeText(t.amount);
        const amountFormattedNorm = normalizeText(formatCurrency(t.amount));
        const dateNorm = normalizeText(t.date || '');

        const searchable = `${descNorm} ${catKeyNorm} ${catFormattedNorm} ${synonymsNorm} ${amountRawNorm} ${amountFormattedNorm} ${dateNorm}`;
        return searchTokens.every((tok) => searchable.includes(tok));
      });
    }

    return sortNewestFirst(list);
  }, [transactions, mode, categoryFilter, monthFilter, searchQuery, formatCurrency]);

  const totalFiltered = useMemo(
    () => filteredList.reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0),
    [filteredList]
  );

  const handleDelete = async (t) => {
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: `¿Está seguro de que desea eliminar ${isIncome ? 'este ingreso' : 'este gasto'}?`,
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteTransaction(t.id);
    showToast(`${isIncome ? 'Ingreso' : 'Gasto'} eliminado exitosamente`, 'success');
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Section Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">
            {isIncome ? 'Ingresos' : 'Gastos'}
          </h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            {isIncome
              ? 'Historial y gestión de tus fuentes de entrada financiera'
              : 'Registro y control detallado de tus salidas de dinero'}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div
            className="px-3.5 py-2 rounded-xl border text-xs font-bold"
            style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
          >
            <span style={{ color: 'var(--text-muted)' }}>Total listado: </span>
            <span
              className={`font-extrabold fn-money ${
                isIncome ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {formatCurrency(totalFiltered)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => openQuickModal(mode)}
            className={`px-4 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer inline-flex items-center gap-2 shadow-sm transition-all ${
              isIncome
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            <i className="fa-solid fa-circle-plus" aria-hidden="true" />
            <span>{isIncome ? 'Añadir Ingreso' : 'Añadir Gasto'}</span>
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="fn-card p-4 grid grid-cols-1 md:grid-cols-3 gap-3.5">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-magnifying-glass mr-1.5" aria-hidden="true" /> Buscar
          </label>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Descripción, categoría, monto..."
            className="fn-input"
          />
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-filter mr-1.5" aria-hidden="true" /> Categoría
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="fn-select"
          >
            <option value="">Todas las categorías</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider block mb-1.5" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-calendar mr-1.5" aria-hidden="true" /> Mes
          </label>
          <div className="flex gap-2">
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="fn-input flex-1"
            />
            {(searchQuery || categoryFilter || monthFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCategoryFilter('');
                  setMonthFilter('');
                }}
                title="Limpiar filtros"
                className="fn-btn-secondary px-3 text-xs shrink-0"
              >
                <i className="fa-solid fa-xmark" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Transactions List */}
      <div className="fn-card p-4 sm:p-5">
        {filteredList.length === 0 ? (
          <div className="text-center py-12" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-receipt text-4xl mb-3 opacity-50 block" aria-hidden="true" />
            <p className="text-sm font-semibold m-0">
              {searchQuery || categoryFilter || monthFilter
                ? `No se encontraron ${isIncome ? 'ingresos' : 'gastos'} con los filtros aplicados`
                : `No hay ${isIncome ? 'ingresos' : 'gastos'} registrados`}
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredList.map((t) => {
              const iconMeta = getCategoryMeta(t.category);
              const account = accounts.find((a) => String(a.id) === String(t.accountId));
              const displayTitle =
                t.description || t.name || t.title || (isIncome ? 'Ingreso' : 'Gasto');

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
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 text-base"
                      style={{ backgroundColor: iconMeta.bg, color: iconMeta.color }}
                    >
                      <i className={`fa-solid ${iconMeta.icon}`} aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold truncate" style={{ color: 'var(--text-main)' }}>
                          {displayTitle}
                        </span>
                        {account && (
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
                        )}
                      </div>
                      <span className="text-xs block truncate" style={{ color: 'var(--text-muted)' }}>
                        {formatCategory(t.category)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <div className="text-right">
                      <span
                        className={`text-sm font-extrabold block fn-money ${
                          isIncome
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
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
                        onClick={() => openQuickModal(mode, t)}
                        title="Editar"
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                      >
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(t)}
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

