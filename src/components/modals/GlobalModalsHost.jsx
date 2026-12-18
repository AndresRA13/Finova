import React from 'react';
import { useFinova } from '../../context/FinovaContext';
import TransactionModal from './TransactionModal';
import AccountModal from './AccountModal';
import TransferModal from './TransferModal';
import BudgetModal from './BudgetModal';
import SavingsGoalModal from './SavingsGoalModal';
import DebtModal from './DebtModal';
import LoanModal from './LoanModal';
import TransactionDetailsModal from './TransactionDetailsModal';
import AllTransactionsModal from './AllTransactionsModal';

export default function GlobalModalsHost() {
  const { quickModal, closeQuickModal } = useFinova();
  const type = quickModal?.type;
  const item = quickModal?.item || null;

  return (
    <>
      <TransactionModal
        open={type === 'income' || type === 'expense'}
        type={type === 'expense' ? 'expense' : 'income'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <AccountModal
        open={type === 'account'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <TransferModal
        open={type === 'transfer'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <BudgetModal
        open={type === 'budget'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <SavingsGoalModal
        open={type === 'savings'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <DebtModal
        open={type === 'debt'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <LoanModal
        open={type === 'loan'}
        editItem={item}
        onClose={closeQuickModal}
      />
      <TransactionDetailsModal
        open={type === 'tx-details'}
        item={item}
        onClose={closeQuickModal}
      />
      <AllTransactionsModal
        open={type === 'all-tx'}
        onClose={closeQuickModal}
      />
    </>
  );
}

