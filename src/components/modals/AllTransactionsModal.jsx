import React, { useMemo, useState } from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import {
  formatCategory,
  formatDisplayDate,
  getCategoryMeta,
  normalizeText,
  sortNewestFirst,
} from '../../utils/finance';

export default function AllTransactionsModal({ open, onClose }) {
  const { transactions, accounts, formatCurrency, openQuickModal, deleteTransaction } = useFinova();
  const { confirm } = useConfirm();
  const { showToast } = useToast();
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');

  const list = useMemo(() => {
    let sorted = sortNewestFirst(transactions);
    if (typeFilter !== 'all') {
      sorted = sorted.filter((t) => t.type === typeFilter);
    }
    const q = normalizeText(search);
    if (!q) return sorted;
    return sorted.filter((t) => {
      const desc = normalizeText(t.description || '');
      const cat = normalizeText(formatCategory(t.category || ''));
      const amt = normalizeText(t.amount);
      return desc.includes(q) || cat.includes(q) || amt.includes(q) || (t.date || '').includes(q);
    });
  }, [transactions, search, typeFilter]);

  const handleDelete = async (t) => {
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: `¿Está seguro de eliminar ${t.type === 'income' ? 'este ingreso' : t.type === 'transfer' ? 'esta transferencia' : 'este gasto'}?`,
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteTransaction(t.id);
    showToast('Transacción eliminada', 'success');
  };

  return (
    <AccessibleModal open={open} onClose={onClose} titleId="all-tx-title" maxWidth="max-w-[780px]">
      <ModalHeader
        titleId="all-tx-title"
        title={`Todas las Transacciones (${transactions.length})`}
        subtitle="Historial completo de ingresos, gastos y transferencias"
        icon="fa-receipt"
        iconGradient="linear-gradient(135deg, #10b981, #059669)"
        onClose={onClose}
      />

      <div className="p-4 border-b space-y-3" style={{ borderColor: 'var(--border-glass)' }}>
        <div className="relative">
          <i
            className="fa-solid fa-magnifying-glass text-xs absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por descripción, categoría, monto o fecha..."
            className="fn-input pl-9!"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: 'Todas' },
            { id: 'income', label: 'Ingresos' },
            { id: 'expense', label: 'Gastos' },
            { id: 'transfer', label: 'Transferencias' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`fn-tab-btn ${typeFilter === tab.id ? 'active' : ''}`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 space-y-2.5 overflow-y-auto flex-1">
        {list.length === 0 ? (
          <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-receipt text-3xl mb-2 opacity-60 block" aria-hidden="true" />
            <p className="text-sm font-medium m-0">No se encontraron transacciones</p>
          </div>
        ) : (
          list.map((t) => {
            const isTransfer = t.type === 'transfer';
            const isIncome = t.type === 'income';
            const meta = getCategoryMeta(t.category);
            const acc = accounts.find((a) => String(a.id) === String(t.accountId));
            const fromAcc = accounts.find((a) => String(a.id) === String(t.fromAccountId));
            const toAcc = accounts.find((a) => String(a.id) === String(t.toAccountId));

            return (
              <div
                key={t.id}
                className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3 rounded-2xl border"
                style={{
                  backgroundColor: 'var(--input-bg)',
                  borderColor: 'var(--border-glass)',
                }}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 text-sm"
                    style={{
                      backgroundColor: isTransfer ? 'rgba(139,92,246,0.14)' : meta.bg,
                      color: isTransfer ? '#8b5cf6' : meta.color,
                    }}
                  >
                    <i
                      className={`fa-solid ${isTransfer ? 'fa-arrows-rotate' : meta.icon}`}
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold truncate m-0" style={{ color: 'var(--text-main)' }}>
                      {t.description || (isTransfer ? 'Transferencia' : formatCategory(t.category))}
                    </p>
                    <p className="text-xs truncate m-0" style={{ color: 'var(--text-muted)' }}>
                      {isTransfer
                        ? `${fromAcc?.name || 'Origen'} ➔ ${toAcc?.name || 'Destino'}`
                        : `${formatCategory(t.category)}${acc ? ` · ${acc.name}` : ''}`}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 ml-auto">
                  <div className="text-right">
                    <p
                      className={`text-sm font-extrabold m-0 fn-money ${
                        isTransfer
                          ? 'text-violet-600 dark:text-violet-400'
                          : isIncome
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isTransfer ? '' : isIncome ? '+' : '-'}
                      {formatCurrency(t.amount)}
                    </p>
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
          })
        )}
      </div>
    </AccessibleModal>
  );
}
