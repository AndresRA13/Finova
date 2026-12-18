import React, { useMemo } from 'react';
import { useFinova } from '../../context/FinovaContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useToast } from '../../context/ToastContext';
import { formatDisplayDate, sortNewestFirst } from '../../utils/finance';
import AccountDebitCard from './AccountDebitCard';

export default function AccountsView() {
  const {
    accounts,
    transactions,
    formatCurrency,
    getAccountBalance,
    openQuickModal,
    deleteAccount,
    deleteTransaction,
  } = useFinova();
  const { confirm } = useConfirm();
  const { showToast } = useToast();

  const { totalBalance, topAccount, topBalance } = useMemo(() => {
    let total = 0;
    let topAcc = null;
    let topBal = -Infinity;

    accounts.forEach((acc) => {
      const bal = getAccountBalance(acc.id);
      total += bal;
      if (bal > topBal) {
        topBal = bal;
        topAcc = acc;
      }
    });

    return {
      totalBalance: total,
      topAccount: topAcc,
      topBalance: topBal === -Infinity ? 0 : topBal,
    };
  }, [accounts, getAccountBalance]);

  const transfers = useMemo(
    () => sortNewestFirst(transactions.filter((t) => t.type === 'transfer')),
    [transactions]
  );

  const handleOpenTransfer = async () => {
    if (accounts.length < 2) {
      const ok = await confirm({
        title: 'Se requieren al menos 2 fondos',
        text: 'Para realizar una transferencia necesitas tener creados al menos 2 fondos (ej. Nequi y Efectivo).',
        icon: 'info',
        confirmText: 'Crear Fondo',
        cancelText: 'Cancelar',
      });
      if (ok) openQuickModal('account');
      return;
    }
    openQuickModal('transfer');
  };

  const handleDeleteAccount = async (acc) => {
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: `¿Está seguro de que desea eliminar el fondo "${acc.name}"?`,
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteAccount(acc.id);
    showToast('Fondo eliminado correctamente', 'success');
  };

  const handleDeleteTransfer = async (t) => {
    const ok = await confirm({
      title: 'Confirmar Eliminación',
      text: '¿Está seguro de que desea eliminar esta transferencia?',
      icon: 'warning',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      danger: true,
    });
    if (!ok) return;
    await deleteTransaction(t.id);
    showToast('Transferencia eliminada', 'success');
  };

  return (
    <div className="animate-fadeIn space-y-5">
      {/* Header */}
      <div className="fn-card p-4 sm:px-6 sm:py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-[22px] font-extrabold m-0">
            Fondos y Cuentas de Dinero
          </h2>
          <p className="text-xs sm:text-[13px] m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Administra tus tarjetas, billeteras digitales, bancos y efectivo en tiempo real.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleOpenTransfer}
            className="px-4 py-2.5 rounded-xl text-sm font-bold text-white cursor-pointer inline-flex items-center gap-2 shadow-sm transition-all"
            style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}
          >
            <i className="fa-solid fa-arrow-right-arrow-left" aria-hidden="true" />
            <span>Transferir Dinero</span>
          </button>

          <button
            type="button"
            onClick={() => openQuickModal('account')}
            className="fn-btn-primary px-4 py-2.5 text-sm"
          >
            <i className="fa-solid fa-circle-plus" aria-hidden="true" />
            <span>Nuevo Fondo</span>
          </button>
        </div>
      </div>

      {/* 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="fn-card p-5 lg:p-4 2xl:p-5 flex items-center gap-4 lg:gap-3">
          <div className="w-12 h-12 lg:w-10 lg:h-10 rounded-2xl bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 flex items-center justify-center text-xl lg:text-base shrink-0">
            <i className="fa-solid fa-building-columns" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs lg:text-[11px] font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Saldo Total Fondos
            </p>
            <h3 className="text-2xl lg:text-[19px] 2xl:text-[22px] font-extrabold m-0 mt-0.5 tabular-nums leading-tight whitespace-nowrap fn-money">
              {formatCurrency(totalBalance)}
            </h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-wallet mr-1" /> Suma acumulada de tus fondos
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/12 text-teal-600 dark:text-teal-400 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-vault" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Fondo Principal
            </p>
            <h3 className="text-xl font-extrabold m-0 mt-0.5 truncate">
              {topAccount ? topAccount.name : 'Ninguno'}
            </h3>
            <span className="text-[11px] font-bold fn-money" style={{ color: 'var(--brand-adaptive)' }}>
              {formatCurrency(topBalance)}
            </span>
          </div>
        </div>

        <div className="fn-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-violet-500/12 text-violet-500 flex items-center justify-center text-xl shrink-0">
            <i className="fa-solid fa-layer-group" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider m-0" style={{ color: 'var(--text-muted)' }}>
              Total de Fondos
            </p>
            <h3 className="text-2xl font-extrabold m-0 mt-0.5">{accounts.length}</h3>
            <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
              <i className="fa-solid fa-list-check mr-1" /> Cuentas configuradas
            </span>
          </div>
        </div>
      </div>

      {/* Debit-Card Style Accounts Grid */}
      {accounts.length === 0 ? (
        <div className="fn-card p-10 text-center">
          <i className="fa-solid fa-credit-card text-4xl mb-3 opacity-50 block" style={{ color: 'var(--text-muted)' }} />
          <p className="text-sm font-bold m-0">No tienes fondos creados aún</p>
          <p className="text-xs mt-1 mb-4" style={{ color: 'var(--text-muted)' }}>
            Presiona &quot;Nuevo Fondo&quot; para agregar Nequi, Efectivo o Bancolombia y verlos como tarjetas en tu billetera.
          </p>
          <button
            type="button"
            onClick={() => openQuickModal('account')}
            className="fn-btn-primary px-5 py-2.5 text-sm"
          >
            <i className="fa-solid fa-plus-circle" /> Crear Mi Primer Fondo
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {accounts.map((acc) => (
            <AccountDebitCard
              key={acc.id}
              account={acc}
              balance={getAccountBalance(acc.id)}
              formatCurrency={formatCurrency}
              onEdit={() => openQuickModal('account', acc)}
              onDelete={() => handleDeleteAccount(acc)}
            />
          ))}
        </div>
      )}

      {/* Transfers History */}
      <div className="fn-card p-4 sm:p-6">
        <div className="mb-4">
          <h3 className="text-base sm:text-lg font-extrabold m-0 flex items-center gap-2">
            <i className="fa-solid fa-clock-rotate-left text-violet-500" aria-hidden="true" />
            Historial de Transferencias entre Fondos
          </h3>
          <p className="text-xs m-0 mt-0.5" style={{ color: 'var(--text-muted)' }}>
            Movimientos y traslados de dinero registrados entre tus cuentas
          </p>
        </div>

        {transfers.length === 0 ? (
          <div className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
            <i className="fa-solid fa-arrow-right-arrow-left text-3xl mb-2 opacity-50 block" aria-hidden="true" />
            <p className="text-sm font-semibold m-0">No hay transferencias entre fondos registradas aún</p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {transfers.map((t) => {
              const fromAcc = accounts.find((a) => String(a.id) === String(t.fromAccountId));
              const toAcc = accounts.find((a) => String(a.id) === String(t.toAccountId));

              return (
                <div
                  key={t.id}
                  className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 p-3.5 rounded-2xl border"
                  style={{
                    backgroundColor: 'var(--input-bg)',
                    borderColor: 'var(--border-glass)',
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ background: 'linear-gradient(135deg, #8b5cf6, #6366f1)' }}
                    >
                      <i className="fa-solid fa-arrows-rotate" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold">Transferencia</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/12 text-violet-600 dark:text-violet-300">
                          <i className="fa-solid fa-right-left mr-1" />
                          {fromAcc?.name || 'Origen'} ➔ {toAcc?.name || 'Destino'}
                        </span>
                      </div>
                      <span className="text-xs block truncate" style={{ color: 'var(--text-muted)' }}>
                        {t.description}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 ml-auto">
                    <div className="text-right">
                      <span className="text-sm font-extrabold block text-violet-600 dark:text-violet-400 fn-money">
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
                        onClick={() => openQuickModal('transfer', t)}
                        title="Editar"
                        className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 cursor-pointer text-xs"
                      >
                        <i className="fa-solid fa-pen" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTransfer(t)}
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
