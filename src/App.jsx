import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/auth/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import AppLayout from './components/layout/AppLayout';

import DashboardView from './components/dashboard/DashboardView';
import TransactionListView from './components/transactions/TransactionListView';
import AccountsView from './components/accounts/AccountsView';
import BudgetView from './components/budget/BudgetView';
import SavingsView from './components/savings/SavingsView';
import DebtsView from './components/debts/DebtsView';
import LoansView from './components/loans/LoansView';
import ReportsView from './components/reports/ReportsView';
import ProfileView from './components/profile/ProfileView';
import SettingsView from './components/settings/SettingsView';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<DashboardView />} />
          <Route path="/expenses" element={<TransactionListView mode="expense" />} />
          <Route path="/income" element={<TransactionListView mode="income" />} />
          <Route path="/accounts" element={<AccountsView />} />
          <Route path="/budget" element={<BudgetView />} />
          <Route path="/savings" element={<SavingsView />} />
          <Route path="/debts" element={<DebtsView />} />
          <Route path="/loans" element={<LoansView />} />
          <Route path="/reports" element={<ReportsView />} />
          <Route path="/profile" element={<ProfileView />} />
          <Route path="/settings" element={<SettingsView />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
