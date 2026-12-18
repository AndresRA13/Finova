import React from 'react';
import AccessibleModal, { ModalHeader } from '../common/AccessibleModal';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { formatCategory, formatDisplayDate, getCategoryMeta } from '../../utils/finance';

export default function TransactionDetailsModal({ open, item, onClose }) {
  const { accounts, formatCurrency, openQuickModal, deleteTransaction } = useFinova();
  const { confirm } = useConfirm();
  const { showToast } = useToast();

  if (!item) return null;

  const isTransfer = item.type === 'transfer';
  const isIncome = item.type === 'income';
  const catMeta = getCategoryMeta(item.category);
  const account = accounts.find((a) => String(a.id) === String(item.accountId));
  const fromAcc = accounts.find((a) => String(a.id) === String(item.fromAccountId));
  const toAcc = accounts.find((a) => String(a.id) === String(item.toAccountId));

  const handleEdit = () => {
    onClose();
    openQuickModal(isTransfer ? 'transfer' : item.type, item);
  };

  const handleDelete = async () => {
    const label = isTransfer ? 'esta transferencia' : isIncome ? 'este ingreso' : 'este gasto';
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: `¿Está seguro de que desea eliminar ${label}?`,
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteTransaction(item.id);
    showToast('Registro eliminado exitosamente', 'success');
    onClose();
  };

  return (
    <AccessibleModal open={open} onClose={onClose} titleId="tx-details-title" maxWidth="max-w-[460px]">
      <ModalHeader
        titleId="tx-details-title"
        title="Detalles de Transacción"
        subtitle={formatDisplayDate(item.date)}
        icon={isTransfer ? 'fa-arrows-rotate' : catMeta.icon}
        iconGradient={
          isTransfer
            ? 'linear-gradient(135deg, #8b5cf6, #6366f1)'
            : isIncome
            ? 'linear-gradient(135deg, #10b981, #059669)'
            : 'linear-gradient(135deg, #f43f5e, #e11d48)'
        }
        onClose={onClose}
      />

      <div className="p-5 space-y-4 overflow-y-auto">
        <div
          className="p-4 rounded-2xl border text-center"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          <span
            className="text-[11px] font-bold uppercase tracking-wider block mb-1"
            style={{ color: 'var(--text-muted)' }}
          >
            {isTransfer ? 'Transferencia entre Fondos' : isIncome ? 'Ingreso' : 'Gasto'}
          </span>
          <p
            className={`text-3xl font-extrabold m-0 fn-money ${
              isTransfer
                ? 'text-violet-600 dark:text-violet-400'
                : isIncome
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {isTransfer ? '' : isIncome ? '+' : '-'}
            {formatCurrency(item.amount)}
          </p>
        </div>

        <div
          className="rounded-2xl border divide-y text-sm px-4"
          style={{ backgroundColor: 'var(--input-bg)', borderColor: 'var(--border-glass)' }}
        >
          {isTransfer ? (
            <div className="py-3 flex justify-between gap-4">
              <strong style={{ color: 'var(--text-muted)' }}>Movimiento:</strong>
              <span className="font-bold text-right">
                {fromAcc?.name || 'Origen'} ➔ {toAcc?.name || 'Destino'}
              </span>
            </div>
          ) : (
            <>
              <div className="py-3 flex justify-between gap-4">
                <strong style={{ color: 'var(--text-muted)' }}>Fondo / Cuenta:</strong>
                <span className="font-bold text-right">{account?.name || 'General / Sin Fondo'}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <strong style={{ color: 'var(--text-muted)' }}>Categoría:</strong>
                <span className="font-bold text-right">{formatCategory(item.category)}</span>
              </div>
            </>
          )}
          <div className="py-3 flex justify-between gap-4">
            <strong style={{ color: 'var(--text-muted)' }}>Descripción:</strong>
            <span className="font-bold text-right">{item.description || '—'}</span>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <strong style={{ color: 'var(--text-muted)' }}>Fecha:</strong>
            <span className="font-bold text-right">{formatDisplayDate(item.date)}</span>
          </div>
          <div className="py-3 flex justify-between gap-4">
            <strong style={{ color: 'var(--text-muted)' }}>ID:</strong>
            <span className="font-mono text-xs truncate max-w-[200px]">{item.id}</span>
          </div>
        </div>

        <div className="flex gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleEdit}
            className="fn-btn-primary flex-1 py-2.5 text-sm"
          >
            <i className="fa-solid fa-pen" aria-hidden="true" /> Editar
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="flex-1 py-2.5 rounded-xl font-bold text-sm text-white bg-rose-600 hover:bg-rose-700 cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <i className="fa-solid fa-trash" aria-hidden="true" /> Eliminar
          </button>
        </div>
      </div>
    </AccessibleModal>
  );
}
