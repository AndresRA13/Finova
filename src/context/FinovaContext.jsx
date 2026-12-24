import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { ref, onValue, push, set, update, remove, get } from 'firebase/database';
import { db } from '../firebase/config';
import { useAuth } from './AuthContext';
import { useTheme } from './ThemeContext';
import { useToast } from './ToastContext';
import {
  getStoredBiometricCredentialId,
  registerBiometricCredential,
  verifyBiometricCredential,
} from '../utils/biometric';
import { detectDeviceInfo } from '../utils/profile';
import {
  addOneMonthYMD,
  computeDefaultNextBillingDate,
  computeLoanMetrics,
  computeLoanMonthlyInterest,
  formatMoney,
  getCurrentMonthStr,
  getLoanHistoryTypeMeta,
  getLoanPaymentParts,
  getLocalTodayStr,
  parseYMD,
} from '../utils/finance';

const FinovaContext = createContext(null);

const DEFAULT_SETTINGS = {
  currency: 'COP',
  language: 'es',
  notifications: true,
  dailySummary: false,
  budgetAlerts: true,
};

const EMPTY_LIST = [];

function getLocalDeviceId() {
  if (typeof window === 'undefined') return 'device-default';
  let id = localStorage.getItem('finova_device_id');
  if (!id) {
    id =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
    localStorage.setItem('finova_device_id', id);
  }
  return id;
}

function mapSnapshotList(snapshot) {
  const data = snapshot.val();
  if (!data || typeof data !== 'object') return [];
  return Object.keys(data).map((key) => ({
    ...data[key],
    id: key,
  }));
}

export function FinovaProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid || null;
  const { setDarkMode, setPrivacyMode, isDark, isPrivacy } = useTheme();
  const { showToast } = useToast();

  const [rawTransactions, setRawTransactions] = useState([]);
  const [rawBudgets, setRawBudgets] = useState([]);
  const [rawSavings, setRawSavings] = useState([]);
  const [rawAccounts, setRawAccounts] = useState([]);
  const [rawDebts, setRawDebts] = useState([]);
  const [rawLoans, setRawLoans] = useState([]);
  const [rawSettings, setRawSettings] = useState(DEFAULT_SETTINGS);
  const [loadedUid, setLoadedUid] = useState(null);

  const transactions = uid ? rawTransactions : EMPTY_LIST;
  const budgets = uid ? rawBudgets : EMPTY_LIST;
  const savings = uid ? rawSavings : EMPTY_LIST;
  const accounts = uid ? rawAccounts : EMPTY_LIST;
  const debts = uid ? rawDebts : EMPTY_LIST;
  const loans = uid ? rawLoans : EMPTY_LIST;
  const settings = uid ? rawSettings : DEFAULT_SETTINGS;
  const dataReady = Boolean(uid && loadedUid === uid);

  // Security Lock state: mutually exclusive ('none' | 'pin' | 'biometric')
  const [lockMethod, setLockMethod] = useState(() => {
    const storedMethod = localStorage.getItem('finova_lock_method');
    if (storedMethod === 'biometric' && getStoredBiometricCredentialId()) {
      return 'biometric';
    }
    const legacyPinEnabled =
      (localStorage.getItem('finova_pin_enabled') || localStorage.getItem('zenly_pin_enabled')) ===
      'true';
    const legacyPinCode =
      localStorage.getItem('finova_pin_code') || localStorage.getItem('zenly_pin_code');
    if ((storedMethod === 'pin' || (!storedMethod && legacyPinEnabled)) && legacyPinCode) {
      return 'pin';
    }
    return 'none';
  });
  const [pinCode, setPinCode] = useState(() => {
    const storedMethod = localStorage.getItem('finova_lock_method');
    if (storedMethod === 'biometric' && getStoredBiometricCredentialId()) {
      return null;
    }
    return localStorage.getItem('finova_pin_code') || localStorage.getItem('zenly_pin_code') || null;
  });
  const [biometricCredId, setBiometricCredId] = useState(() => {
    const storedMethod = localStorage.getItem('finova_lock_method');
    return storedMethod === 'biometric' ? getStoredBiometricCredentialId() : null;
  });
  const [isAppLocked, setIsAppLocked] = useState(() => {
    const storedMethod = localStorage.getItem('finova_lock_method');
    const bioId = getStoredBiometricCredentialId();
    if (storedMethod === 'biometric' && bioId) return true;
    const legacyPinEnabled =
      (localStorage.getItem('finova_pin_enabled') || localStorage.getItem('zenly_pin_enabled')) ===
      'true';
    const code = localStorage.getItem('finova_pin_code') || localStorage.getItem('zenly_pin_code');
    return Boolean((storedMethod === 'pin' || (!storedMethod && legacyPinEnabled)) && code);
  });

  const [lockTimeoutSec, setLockTimeoutSec] = useState(() => {
    const saved = Number(localStorage.getItem('finova_lock_timeout_sec'));
    return Number.isFinite(saved) && saved >= 0 ? saved : 0;
  });

  const pinEnabled = lockMethod === 'pin' && Boolean(pinCode);
  const biometricEnabled = lockMethod === 'biometric' && Boolean(biometricCredId);
  const lockEnabled = pinEnabled || biometricEnabled;
  const biometricPromptActiveRef = useRef(false);
  const lastHiddenAtRef = useRef(null);

  const [quickModal, setQuickModal] = useState(() => {
    if (typeof window === 'undefined') return null;
    const action = new URLSearchParams(window.location.search).get('action');
    if (action === 'income' || action === 'expense' || action === 'transfer') {
      return { type: action, item: null };
    }
    return null;
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.has('action')) {
      params.delete('action');
      const query = params.toString();
      const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
      window.history.replaceState({}, '', nextUrl);
    }
  }, []);
  const processingLoanAccrualsRef = useRef(false);
  const syncedInitialThemeRef = useRef(false);

  const openQuickModal = useCallback((type, item = null) => {
    setQuickModal({ type, item });
  }, []);

  const closeQuickModal = useCallback(() => {
    setQuickModal(null);
  }, []);

  const formatCurrency = useCallback(
    (amount) => formatMoney(amount, settings.currency || 'COP'),
    [settings.currency]
  );

  // Automatic loan monthly interest accrual
  const processLoanInterestAccruals = useCallback(async (loansList, targetUid) => {
    if (!targetUid || !loansList || loansList.length === 0 || processingLoanAccrualsRef.current) {
      return;
    }

    const todayStr = getLocalTodayStr();
    const pendingUpdates = [];

    loansList.forEach((loan) => {
      const m = computeLoanMetrics(loan);
      if (
        m.isCompleted ||
        m.principalRemaining <= 0 ||
        m.monthlyInterest <= 0 ||
        !loan.nextBillingDate
      ) {
        return;
      }

      if (loan.nextBillingDate <= todayStr) {
        let nextDate = loan.nextBillingDate;
        let accruedMonths = m.accruedMonths;
        let accruedInterest = m.accruedInterest;
        const billingDay = parseInt(loan.billingDay, 10) || parseYMD(loan.startDate)?.day || 1;
        const historyEntries = [];
        let safety = 0;

        while (nextDate && nextDate <= todayStr && safety < 120) {
          safety += 1;
          accruedMonths += 1;
          accruedInterest = Math.round((accruedInterest + m.monthlyInterest) * 100) / 100;
          historyEntries.push({
            amount: m.monthlyInterest,
            date: nextDate,
            type: 'interest_accrued',
            note: `Interés mensual acumulado automático (Mes #${accruedMonths})`,
            timestamp: new Date().toISOString(),
          });
          nextDate = addOneMonthYMD(nextDate, billingDay);
        }

        if (safety > 0) {
          pendingUpdates.push({
            loanId: loan.id,
            patch: {
              accruedMonths,
              accruedInterest,
              nextBillingDate: nextDate,
              status: 'active',
              updatedAt: new Date().toISOString(),
            },
            historyEntries,
          });
        }
      }
    });

    if (pendingUpdates.length === 0) return;

    processingLoanAccrualsRef.current = true;
    try {
      await Promise.all(
        pendingUpdates.map((u) => {
          const histPromises = u.historyEntries.map((entry) => {
            const histRef = push(ref(db, `loans_history/${targetUid}/${u.loanId}`));
            return set(histRef, { ...entry, id: histRef.key });
          });
          return Promise.all([
            update(ref(db, `loans/${targetUid}/${u.loanId}`), u.patch),
            ...histPromises,
          ]);
        })
      );
    } catch (err) {
      console.error('Error acumulando intereses de préstamos:', err);
    } finally {
      processingLoanAccrualsRef.current = false;
    }
  }, []);

  // Realtime Database Subscriptions per $uid
  useEffect(() => {
    if (!uid) {
      syncedInitialThemeRef.current = false;
      return undefined;
    }

    const loadedFlags = { tx: false, acc: false };
    const markReady = (key) => {
      loadedFlags[key] = true;
      if (loadedFlags.tx && loadedFlags.acc) setLoadedUid(uid);
    };

    const unsubTx = onValue(ref(db, `transactions/${uid}`), (snap) => {
      setRawTransactions(mapSnapshotList(snap));
      markReady('tx');
    });

    const unsubBudgets = onValue(ref(db, `budgets/${uid}`), (snap) => {
      setRawBudgets(mapSnapshotList(snap));
    });

    const unsubSavings = onValue(ref(db, `savings/${uid}`), (snap) => {
      setRawSavings(mapSnapshotList(snap));
    });

    const unsubAccounts = onValue(ref(db, `accounts/${uid}`), (snap) => {
      setRawAccounts(mapSnapshotList(snap));
      markReady('acc');
    });

    const unsubDebts = onValue(ref(db, `debts/${uid}`), (snap) => {
      setRawDebts(mapSnapshotList(snap));
    });

    const unsubLoans = onValue(ref(db, `loans/${uid}`), (snap) => {
      const list = mapSnapshotList(snap);
      setRawLoans(list);
      processLoanInterestAccruals(list, uid);
    });

    const unsubSettings = onValue(ref(db, `users/${uid}/settings`), (snap) => {
      const data = snap.val();
      if (!data) return;
      setRawSettings({ ...DEFAULT_SETTINGS, ...data });

      if (!syncedInitialThemeRef.current) {
        syncedInitialThemeRef.current = true;
        if (data.theme && !localStorage.getItem('finova_theme')) {
          setDarkMode(data.theme === 'dark');
        }
        if (typeof data.privacyMode === 'boolean' && !localStorage.getItem('finova_privacy')) {
          setPrivacyMode(data.privacyMode);
        }
      }

      // Security lock method & timeout are intentionally per-device (stored in localStorage)
      // so e.g. phone can use Fingerprint while PC uses PIN independently without overwriting each other.
      if (
        typeof data.lockTimeoutSec === 'number' &&
        data.lockTimeoutSec >= 0 &&
        localStorage.getItem('finova_lock_timeout_sec') === null
      ) {
        setLockTimeoutSec(data.lockTimeoutSec);
        localStorage.setItem('finova_lock_timeout_sec', String(data.lockTimeoutSec));
      }
    });

    return () => {
      unsubTx();
      unsubBudgets();
      unsubSavings();
      unsubAccounts();
      unsubDebts();
      unsubLoans();
      unsubSettings();
    };
  }, [uid, processLoanInterestAccruals, setDarkMode, setPrivacyMode]);

  // Security lock when returning from background on PWA / mobile (respecting timeout)
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        lastHiddenAtRef.current = Date.now();
        return;
      }
      if (biometricPromptActiveRef.current) return;
      if (document.visibilityState === 'visible' && uid && lockEnabled) {
        const hiddenAt = lastHiddenAtRef.current;
        lastHiddenAtRef.current = null;
        if (lockTimeoutSec === 0 || hiddenAt === null) {
          setIsAppLocked(true);
        } else {
          const elapsedSec = (Date.now() - hiddenAt) / 1000;
          if (elapsedSec >= lockTimeoutSec) {
            setIsAppLocked(true);
          }
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => document.removeEventListener('visibilitychange', handleVisibility);
  }, [uid, lockEnabled, lockTimeoutSec]);

  const updateLockTimeout = useCallback(
    async (seconds) => {
      const clean = Math.max(0, Number(seconds) || 0);
      setLockTimeoutSec(clean);
      localStorage.setItem('finova_lock_timeout_sec', String(clean));
      setRawSettings((prev) => ({ ...prev, lockTimeoutSec: clean }));
      if (uid) {
        await set(ref(db, `users/${uid}/settings/lockTimeoutSec`), clean);
      }
    },
    [uid]
  );

  const lockApp = useCallback(() => {
    if (lockEnabled) {
      setIsAppLocked(true);
    }
  }, [lockEnabled]);

  const unlockApp = useCallback(() => {
    setIsAppLocked(false);
    showToast('Finova Desbloqueado', 'success');
  }, [showToast]);

  const setupPin = useCallback(
    async (newPin) => {
      const deviceId = getLocalDeviceId();
      const deviceInfo = detectDeviceInfo();
      const deviceMeta = {
        method: 'pin',
        label: deviceInfo.label,
        deviceType: deviceInfo.deviceType,
        updatedAt: new Date().toISOString(),
      };
      setLockMethod('pin');
      setPinCode(newPin);
      setBiometricCredId(null);
      localStorage.setItem('finova_lock_method', 'pin');
      localStorage.setItem('finova_pin_enabled', 'true');
      localStorage.setItem('finova_pin_code', newPin);
      localStorage.removeItem('finova_biometric_cred_id');
      if (uid) {
        await set(ref(db, `users/${uid}/settings/deviceLocks/${deviceId}`), deviceMeta);
      }
    },
    [uid]
  );

  const setupBiometric = useCallback(async () => {
    biometricPromptActiveRef.current = true;
    try {
      const res = await registerBiometricCredential({
        uid,
        email: user?.email,
        displayName: user?.displayName,
      });
      if (!res.success) return res;

      const deviceId = getLocalDeviceId();
      const deviceInfo = detectDeviceInfo();
      const deviceMeta = {
        method: 'biometric',
        label: deviceInfo.label,
        deviceType: deviceInfo.deviceType,
        updatedAt: new Date().toISOString(),
      };
      setLockMethod('biometric');
      setBiometricCredId(res.credentialId);
      setPinCode(null);
      setIsAppLocked(false);
      localStorage.setItem('finova_lock_method', 'biometric');
      localStorage.setItem('finova_biometric_cred_id', res.credentialId);
      localStorage.removeItem('finova_pin_enabled');
      localStorage.removeItem('finova_pin_code');
      localStorage.removeItem('zenly_pin_enabled');
      localStorage.removeItem('zenly_pin_code');
      if (uid) {
        await set(ref(db, `users/${uid}/settings/deviceLocks/${deviceId}`), deviceMeta);
      }
      return { success: true };
    } finally {
      setTimeout(() => {
        biometricPromptActiveRef.current = false;
      }, 600);
    }
  }, [uid, user]);

  const verifyBiometricUnlock = useCallback(async () => {
    biometricPromptActiveRef.current = true;
    try {
      return await verifyBiometricCredential(biometricCredId);
    } finally {
      setTimeout(() => {
        biometricPromptActiveRef.current = false;
      }, 600);
    }
  }, [biometricCredId]);

  const disableSecurityLock = useCallback(async () => {
    const deviceId = getLocalDeviceId();
    const deviceInfo = detectDeviceInfo();
    const deviceMeta = {
      method: 'none',
      label: deviceInfo.label,
      deviceType: deviceInfo.deviceType,
      updatedAt: new Date().toISOString(),
    };
    setLockMethod('none');
    setPinCode(null);
    setBiometricCredId(null);
    setIsAppLocked(false);
    localStorage.setItem('finova_lock_method', 'none');
    localStorage.removeItem('finova_pin_enabled');
    localStorage.removeItem('finova_pin_code');
    localStorage.removeItem('finova_biometric_cred_id');
    localStorage.removeItem('zenly_pin_enabled');
    localStorage.removeItem('zenly_pin_code');
    if (uid) {
      await set(ref(db, `users/${uid}/settings/deviceLocks/${deviceId}`), deviceMeta);
    }
  }, [uid]);

  const disablePin = disableSecurityLock;

  const updateSettings = useCallback(
    async (partial) => {
      const next = {
        ...partial,
        theme: partial.theme ?? (isDark ? 'dark' : 'light'),
        privacyMode: partial.privacyMode ?? isPrivacy,
      };
      setRawSettings((prev) => ({ ...prev, ...next }));
      if (uid) {
        await update(ref(db, `users/${uid}/settings`), next);
      }
    },
    [uid, isDark, isPrivacy]
  );

  const getAccountBalance = useCallback(
    (accountId) => {
      const account = accounts.find((a) => String(a.id) === String(accountId));
      if (!account) return 0;
      const initial = parseFloat(account.balance) || 0;
      let incomeSum = 0;
      let expenseSum = 0;
      let transferInSum = 0;
      let transferOutSum = 0;

      transactions.forEach((t) => {
        const val = parseFloat(t.amount) || 0;
        if (t.type === 'income' && String(t.accountId) === String(accountId)) incomeSum += val;
        if (t.type === 'expense' && String(t.accountId) === String(accountId)) expenseSum += val;
        if (t.type === 'transfer') {
          if (String(t.fromAccountId) === String(accountId)) transferOutSum += val;
          if (String(t.toAccountId) === String(accountId)) transferInSum += val;
        }
      });

      return initial + incomeSum - expenseSum + transferInSum - transferOutSum;
    },
    [accounts, transactions]
  );

  const stats = useMemo(() => {
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const expenses = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);

    const initialAccountBalances = accounts.reduce(
      (sum, acc) => sum + (parseFloat(acc.balance) || 0),
      0
    );

    const balance = initialAccountBalances + income - expenses;
    const savingsRate =
      income > 0 ? ((Math.max(0, income - expenses) / income) * 100).toFixed(1) : '0';

    const totalSavings = savings.reduce((sum, g) => sum + (parseFloat(g.currentAmount) || 0), 0);

    const totalLoansPending = loans.reduce((sum, l) => {
      const m = computeLoanMetrics(l);
      return m.isCompleted ? sum : sum + m.totalRemaining;
    }, 0);

    const totalDebtsPayable = debts.reduce((sum, d) => {
      const rem = Math.max(0, (parseFloat(d.amount) || 0) - (parseFloat(d.paidAmount) || 0));
      return d.status !== 'completed' && rem > 0 && d.type === 'payable' ? sum + rem : sum;
    }, 0);

    return {
      income,
      expenses,
      balance,
      savingsRate,
      totalSavings,
      totalLoansPending,
      totalDebtsPayable,
    };
  }, [transactions, accounts, savings, loans, debts]);

  // Track dismissed/read alert IDs per user (merged with Firebase users/{uid}/settings/readAlerts)
  const [localReadAlerts, setLocalReadAlerts] = useState(() => {
    try {
      const saved = localStorage.getItem('finova_read_alerts');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const allFinancialAlerts = useMemo(() => {
    const alerts = [];
    const todayStr = getLocalTodayStr();
    const currentMonth = getCurrentMonthStr();

    debts.forEach((d) => {
      const rem = Math.max(0, (parseFloat(d.amount) || 0) - (parseFloat(d.paidAmount) || 0));
      if (d.status !== 'completed' && rem > 0 && d.dueDate && d.dueDate <= todayStr) {
        alerts.push({
          id: `debt-${d.id}`,
          severity: 'danger',
          icon: 'fa-hand-holding-dollar',
          title: `Deuda vencida: ${d.personOrEntity}`,
          description: `${d.type === 'payable' ? 'Por pagar' : 'Por cobrar'}: ${formatMoney(rem, settings.currency)}`,
          route: '/debts',
        });
      }
    });

    loans.forEach((l) => {
      const m = computeLoanMetrics(l);
      if (!m.isCompleted && m.interestRemaining > 0) {
        alerts.push({
          id: `loan-${l.id}`,
          severity: 'warning',
          icon: 'fa-file-invoice-dollar',
          title: `Interés pendiente: ${l.borrowerName}`,
          description: `${m.unpaidMonthsApprox} mes(es) acumulados · ${formatMoney(m.interestRemaining, settings.currency)}`,
          route: '/loans',
        });
      }
    });

    if (settings.budgetAlerts !== false) {
      budgets
        .filter((b) => b.month === currentMonth)
        .forEach((b) => {
          const spent = transactions
            .filter(
              (t) =>
                t.type === 'expense' &&
                t.category === b.category &&
                t.date?.startsWith(currentMonth)
            )
            .reduce((sum, t) => sum + (parseFloat(t.amount) || 0), 0);
          const pct = b.amount > 0 ? (spent / b.amount) * 100 : 0;
          if (spent > b.amount) {
            alerts.push({
              id: `budget-over-${b.id}`,
              severity: 'danger',
              icon: 'fa-wallet',
              title: 'Presupuesto excedido',
              description: `Superaste el límite en ${formatMoney(spent - b.amount, settings.currency)}`,
              route: '/budget',
            });
          } else if (pct >= 80) {
            alerts.push({
              id: `budget-warn-${b.id}`,
              severity: 'warning',
              icon: 'fa-triangle-exclamation',
              title: `Presupuesto al ${Math.round(pct)}%`,
              description: 'Cerca del tope mensual configurado.',
              route: '/budget',
            });
          }
        });
    }

    return alerts;
  }, [debts, loans, budgets, transactions, settings.budgetAlerts, settings.currency]);

  const financialAlerts = useMemo(() => {
    const remoteRead = settings.readAlerts && typeof settings.readAlerts === 'object'
      ? settings.readAlerts
      : {};
    const localRead = uid && localReadAlerts[uid] && typeof localReadAlerts[uid] === 'object'
      ? localReadAlerts[uid]
      : {};
    return allFinancialAlerts.filter((alert) => !remoteRead[alert.id] && !localRead[alert.id]);
  }, [allFinancialAlerts, settings.readAlerts, localReadAlerts, uid]);

  const markAlertAsRead = useCallback(
    async (alertId) => {
      if (!alertId || !uid) return;
      const patch = { [alertId]: true };
      setRawSettings((prev) => ({
        ...prev,
        readAlerts: { ...(prev.readAlerts || {}), ...patch },
      }));
      setLocalReadAlerts((prev) => {
        const next = {
          ...prev,
          [uid]: { ...(prev[uid] || {}), ...patch },
        };
        try {
          localStorage.setItem('finova_read_alerts', JSON.stringify(next));
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      await update(ref(db, `users/${uid}/settings/readAlerts`), patch);
    },
    [uid]
  );

  const markAllAlertsAsRead = useCallback(async () => {
    if (!uid || financialAlerts.length === 0) return;
    const patch = {};
    financialAlerts.forEach((alert) => {
      patch[alert.id] = true;
    });
    setRawSettings((prev) => ({
      ...prev,
      readAlerts: { ...(prev.readAlerts || {}), ...patch },
    }));
    setLocalReadAlerts((prev) => {
      const next = {
        ...prev,
        [uid]: { ...(prev[uid] || {}), ...patch },
      };
      try {
        localStorage.setItem('finova_read_alerts', JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
    await update(ref(db, `users/${uid}/settings/readAlerts`), patch);
  }, [uid, financialAlerts]);

  // --- CRUD: TRANSACTIONS & TRANSFERS ---
  const addTransaction = useCallback(
    async ({ type, amount, category, accountId, description, date }) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const newRef = push(ref(db, `transactions/${uid}`));
      const payload = {
        id: newRef.key,
        type,
        amount: parseFloat(amount),
        category,
        accountId: accountId || '',
        description: (description || '').trim() || `${type === 'income' ? 'Ingreso' : 'Gasto'} transacción`,
        date,
        timestamp: new Date().toISOString(),
      };
      await set(newRef, payload);
      return payload;
    },
    [uid]
  );

  const updateTransaction = useCallback(
    async (id, { type, amount, category, accountId, description, date }) => {
      if (!uid || !id) return;
      await update(ref(db, `transactions/${uid}/${id}`), {
        amount: parseFloat(amount),
        category,
        accountId: accountId || '',
        description: (description || '').trim() || `${type === 'income' ? 'Ingreso' : 'Gasto'} transacción`,
        date,
        timestamp: new Date().toISOString(),
      });
    },
    [uid]
  );

  const deleteTransaction = useCallback(
    async (id) => {
      if (!uid || !id) return;
      await remove(ref(db, `transactions/${uid}/${id}`));
    },
    [uid]
  );

  const addTransfer = useCallback(
    async ({ fromAccountId, toAccountId, amount, description, date }) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const fromAcc = accounts.find((a) => String(a.id) === String(fromAccountId));
      const toAcc = accounts.find((a) => String(a.id) === String(toAccountId));
      const defaultDesc = `Transferencia (${fromAcc ? fromAcc.name : 'Origen'} ➔ ${toAcc ? toAcc.name : 'Destino'})`;

      const newRef = push(ref(db, `transactions/${uid}`));
      const payload = {
        id: newRef.key,
        type: 'transfer',
        fromAccountId,
        toAccountId,
        amount: parseFloat(amount),
        description: (description || '').trim() || defaultDesc,
        date,
        timestamp: new Date().toISOString(),
      };
      await set(newRef, payload);
      return payload;
    },
    [uid, accounts]
  );

  const updateTransfer = useCallback(
    async (id, { fromAccountId, toAccountId, amount, description, date }) => {
      if (!uid || !id) return;
      const fromAcc = accounts.find((a) => String(a.id) === String(fromAccountId));
      const toAcc = accounts.find((a) => String(a.id) === String(toAccountId));
      const defaultDesc = `Transferencia (${fromAcc ? fromAcc.name : 'Origen'} ➔ ${toAcc ? toAcc.name : 'Destino'})`;

      await update(ref(db, `transactions/${uid}/${id}`), {
        fromAccountId,
        toAccountId,
        amount: parseFloat(amount),
        description: (description || '').trim() || defaultDesc,
        date,
        timestamp: new Date().toISOString(),
      });
    },
    [uid, accounts]
  );

  // --- CRUD: ACCOUNTS ---
  const addAccount = useCallback(
    async ({ name, type, balance, color }) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const newRef = push(ref(db, `accounts/${uid}`));
      const payload = {
        id: newRef.key,
        name: name.trim(),
        type,
        balance: parseFloat(balance) || 0,
        color: color || '#059669',
        timestamp: new Date().toISOString(),
      };
      await set(newRef, payload);
      return payload;
    },
    [uid]
  );

  const updateAccount = useCallback(
    async (id, { name, type, balance, color }) => {
      if (!uid || !id) return;
      await update(ref(db, `accounts/${uid}/${id}`), {
        name: name.trim(),
        type,
        balance: parseFloat(balance) || 0,
        color: color || '#059669',
        timestamp: new Date().toISOString(),
      });
    },
    [uid]
  );

  const deleteAccount = useCallback(
    async (id) => {
      if (!uid || !id) return;
      await remove(ref(db, `accounts/${uid}/${id}`));
    },
    [uid]
  );

  // --- CRUD: BUDGETS ---
  const addBudget = useCallback(
    async ({ category, amount, month }) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const newRef = push(ref(db, `budgets/${uid}`));
      const payload = {
        id: newRef.key,
        category,
        amount: parseFloat(amount),
        month,
        timestamp: new Date().toISOString(),
      };
      await set(newRef, payload);
      return payload;
    },
    [uid]
  );

  const updateBudget = useCallback(
    async (id, { category, amount, month }) => {
      if (!uid || !id) return;
      await update(ref(db, `budgets/${uid}/${id}`), {
        category,
        amount: parseFloat(amount),
        month,
        timestamp: new Date().toISOString(),
      });
    },
    [uid]
  );

  const deleteBudget = useCallback(
    async (id) => {
      if (!uid || !id) return;
      await remove(ref(db, `budgets/${uid}/${id}`));
    },
    [uid]
  );

  // --- CRUD: SAVINGS ---
  const addSavingsGoal = useCallback(
    async ({ name, targetAmount, categoryIcon, targetDate }) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const newRef = push(ref(db, `savings/${uid}`));
      const payload = {
        id: newRef.key,
        name: name.trim(),
        targetAmount: parseFloat(targetAmount),
        currentAmount: 0,
        categoryIcon: categoryIcon || 'piggy-bank',
        targetDate: targetDate || '',
        createdAt: new Date().toISOString(),
      };
      await set(newRef, payload);
      return payload;
    },
    [uid]
  );

  const updateSavingsGoal = useCallback(
    async (id, { name, targetAmount, categoryIcon, targetDate }) => {
      if (!uid || !id) return;
      await update(ref(db, `savings/${uid}/${id}`), {
        name: name.trim(),
        targetAmount: parseFloat(targetAmount),
        categoryIcon: categoryIcon || 'piggy-bank',
        targetDate: targetDate || '',
        updatedAt: new Date().toISOString(),
      });
    },
    [uid]
  );

  const deleteSavingsGoal = useCallback(
    async (id) => {
      if (!uid || !id) return;
      await Promise.all([
        remove(ref(db, `savings/${uid}/${id}`)),
        remove(ref(db, `savings_history/${uid}/${id}`)),
      ]);
    },
    [uid]
  );

  const addSavingsTransaction = useCallback(
    async (goal, { opType, amount, description, date }) => {
      if (!uid || !goal) return null;
      const val = parseFloat(amount);
      const current = parseFloat(goal.currentAmount) || 0;
      const nextAmount = opType === 'deposit' ? current + val : Math.max(0, current - val);

      const historyRef = push(ref(db, `savings_history/${uid}/${goal.id}`));
      await set(historyRef, {
        id: historyRef.key,
        type: opType,
        amount: val,
        description:
          (description || '').trim() || (opType === 'deposit' ? 'Abono a ahorro' : 'Retiro de ahorro'),
        date,
        timestamp: new Date().toISOString(),
      });

      await update(ref(db, `savings/${uid}/${goal.id}`), {
        currentAmount: nextAmount,
        updatedAt: new Date().toISOString(),
      });

      return nextAmount;
    },
    [uid]
  );

  const fetchSavingsHistory = useCallback(
    async (goalId) => {
      if (!uid || !goalId) return [];
      const snap = await get(ref(db, `savings_history/${uid}/${goalId}`));
      return mapSnapshotList(snap);
    },
    [uid]
  );

  // --- CRUD: DEBTS ---
  const addDebt = useCallback(
    async ({ personOrEntity, type, amount, paidAmount, dueDate, description }) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const total = parseFloat(amount);
      const paid = parseFloat(paidAmount) || 0;
      const newRef = push(ref(db, `debts/${uid}`));
      const payload = {
        id: newRef.key,
        personOrEntity: personOrEntity.trim(),
        type,
        amount: total,
        paidAmount: paid,
        dueDate: dueDate || '',
        description: (description || '').trim(),
        status: paid >= total ? 'completed' : 'active',
        createdAt: new Date().toISOString(),
      };
      await set(newRef, payload);
      return payload;
    },
    [uid]
  );

  const updateDebt = useCallback(
    async (id, { personOrEntity, type, amount, paidAmount, dueDate, description }) => {
      if (!uid || !id) return;
      const total = parseFloat(amount);
      const paid = parseFloat(paidAmount) || 0;
      await update(ref(db, `debts/${uid}/${id}`), {
        personOrEntity: personOrEntity.trim(),
        type,
        amount: total,
        paidAmount: paid,
        dueDate: dueDate || '',
        description: (description || '').trim(),
        status: paid >= total ? 'completed' : 'active',
        updatedAt: new Date().toISOString(),
      });
    },
    [uid]
  );

  const deleteDebt = useCallback(
    async (id) => {
      if (!uid || !id) return;
      await Promise.all([
        remove(ref(db, `debts/${uid}/${id}`)),
        remove(ref(db, `debts_history/${uid}/${id}`)),
      ]);
    },
    [uid]
  );

  const executeDebtPayment = useCallback(
    async (debt, { amount, accountId, date, note }) => {
      if (!uid || !debt) return null;
      const payAmount = parseFloat(amount);
      const currentPaid = parseFloat(debt.paidAmount) || 0;
      const newPaidAmount = currentPaid + payAmount;
      const isCompleted = newPaidAmount >= parseFloat(debt.amount);
      const isPayable = debt.type === 'payable';
      const account = accounts.find((a) => String(a.id) === String(accountId));
      const accountName = account ? account.name : 'Fondo seleccionado';
      const finalDate = date || getLocalTodayStr();

      const txRef = push(ref(db, `transactions/${uid}`));
      const txData = {
        id: txRef.key,
        type: isPayable ? 'expense' : 'income',
        amount: payAmount,
        category: 'other',
        accountId,
        description: isPayable
          ? `Pago de deuda: ${debt.personOrEntity}${note ? ` (${note})` : ''}`
          : `Cobro de deuda: ${debt.personOrEntity}${note ? ` (${note})` : ''}`,
        date: finalDate,
        timestamp: new Date().toISOString(),
      };

      const historyRef = push(ref(db, `debts_history/${uid}/${debt.id}`));
      const historyData = {
        id: historyRef.key,
        amount: payAmount,
        accountId,
        accountName,
        date: finalDate,
        note: note || '',
        type: isPayable ? 'payment' : 'collection',
        timestamp: new Date().toISOString(),
      };

      await Promise.all([
        set(txRef, txData),
        set(historyRef, historyData),
        update(ref(db, `debts/${uid}/${debt.id}`), {
          paidAmount: newPaidAmount,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date().toISOString(),
        }),
      ]);

      return { isCompleted, accountName };
    },
    [uid, accounts]
  );

  const fetchDebtHistory = useCallback(
    async (debtId) => {
      if (!uid || !debtId) return [];
      const snap = await get(ref(db, `debts_history/${uid}/${debtId}`));
      return mapSnapshotList(snap);
    },
    [uid]
  );

  // --- CRUD: LOANS ---
  const addLoan = useCallback(
    async (payload) => {
      if (!uid) throw new Error('Debes iniciar sesión primero');
      const {
        borrowerName,
        principalAmount,
        interestMode,
        perMillionRate,
        interestRate,
        fixedVal,
        recalcOnRemaining,
        startDate,
        billingDay,
        isLegacy,
        unpaidMonths,
        principalPaid,
        interestPaid,
        nextBillingDate,
        accountOriginId,
        notes,
      } = payload;

      const principal = parseFloat(principalAmount);
      const monthlyInterestAmount = computeLoanMonthlyInterest(
        principal,
        interestMode,
        interestRate,
        fixedVal,
        perMillionRate
      );
      const unpaid = isLegacy ? Math.max(0, parseFloat(unpaidMonths) || 0) : 0;
      const prinPaid = isLegacy ? Math.max(0, parseFloat(principalPaid) || 0) : 0;
      const intPaid = isLegacy ? Math.max(0, parseFloat(interestPaid) || 0) : 0;

      const accruedInterest = Math.round((intPaid + unpaid * monthlyInterestAmount) * 100) / 100;
      const paidMonthsApprox =
        monthlyInterestAmount > 0 ? Math.round(intPaid / monthlyInterestAmount) : 0;
      const accruedMonths = Math.round(unpaid + paidMonthsApprox);
      const principalRemaining = Math.max(0, principal - prinPaid);
      const interestRemaining = Math.max(0, accruedInterest - intPaid);
      const status = principalRemaining <= 0 && interestRemaining <= 0 ? 'completed' : 'active';
      const safeNextBilling =
        nextBillingDate || computeDefaultNextBillingDate(startDate, billingDay, isLegacy, unpaid);

      const newRef = push(ref(db, `loans/${uid}`));
      const loanData = {
        id: newRef.key,
        borrowerName: borrowerName.trim(),
        principalAmount: principal,
        principalPaid: prinPaid,
        interestMode,
        perMillionRate: interestMode === 'per_million' ? parseFloat(perMillionRate) || 0 : 0,
        interestRate: interestMode === 'percentage' ? parseFloat(interestRate) || 0 : 0,
        recalcOnRemaining: interestMode !== 'fixed' && Boolean(recalcOnRemaining),
        monthlyInterestAmount,
        startDate,
        billingDay,
        nextBillingDate: safeNextBilling,
        accruedMonths,
        accruedInterest,
        interestPaid: intPaid,
        isLegacy: Boolean(isLegacy),
        notes: (notes || '').trim(),
        status,
        createdAt: new Date().toISOString(),
      };

      const tasks = [set(newRef, loanData)];
      const histRef = push(ref(db, `loans_history/${uid}/${newRef.key}`));
      tasks.push(
        set(histRef, {
          id: histRef.key,
          amount: principal,
          date: startDate,
          type: isLegacy ? 'legacy_import' : 'loan_created',
          note: isLegacy
            ? `Préstamo previo digitalizado con ${unpaid} mes(es) de interés pendiente (${formatMoney(unpaid * monthlyInterestAmount, settings.currency)})`
            : `Préstamo personal entregado a ${borrowerName.trim()}`,
          timestamp: new Date().toISOString(),
        })
      );

      if (!isLegacy && accountOriginId) {
        const txRef = push(ref(db, `transactions/${uid}`));
        tasks.push(
          set(txRef, {
            id: txRef.key,
            type: 'expense',
            amount: principal,
            category: 'other',
            accountId: accountOriginId,
            description: `Préstamo personal entregado a: ${borrowerName.trim()}`,
            date: startDate,
            timestamp: new Date().toISOString(),
          })
        );
      }

      await Promise.all(tasks);
      return loanData;
    },
    [uid, settings.currency]
  );

  const updateLoan = useCallback(
    async (existingLoan, payload) => {
      if (!uid || !existingLoan) return;
      const {
        borrowerName,
        principalAmount,
        interestMode,
        perMillionRate,
        interestRate,
        fixedVal,
        recalcOnRemaining,
        startDate,
        billingDay,
        isLegacy,
        unpaidMonths,
        principalPaid,
        interestPaid,
        nextBillingDate,
        notes,
        unpaidChanged,
        intPaidChanged,
      } = payload;

      const principal = parseFloat(principalAmount);
      const monthlyInterestAmount = computeLoanMonthlyInterest(
        principal,
        interestMode,
        interestRate,
        fixedVal,
        perMillionRate
      );

      const prinPaid = Math.max(0, parseFloat(principalPaid) || 0);
      const intPaid = Math.max(0, parseFloat(interestPaid) || 0);
      const unpaid = isLegacy ? Math.max(0, parseFloat(unpaidMonths) || 0) : 0;

      let accruedInterest = parseFloat(existingLoan.accruedInterest) || 0;
      let accruedMonths = parseInt(existingLoan.accruedMonths, 10) || 0;
      const monthlyChanged =
        monthlyInterestAmount !== (parseFloat(existingLoan.monthlyInterestAmount) || 0);

      if (unpaidChanged || intPaidChanged || monthlyChanged || !isLegacy) {
        accruedInterest = Math.round((intPaid + unpaid * monthlyInterestAmount) * 100) / 100;
        const paidMonthsApprox =
          monthlyInterestAmount > 0 ? Math.round(intPaid / monthlyInterestAmount) : 0;
        accruedMonths = Math.round(unpaid + paidMonthsApprox);
      }

      const principalRemaining = Math.max(0, principal - prinPaid);
      const interestRemaining = Math.max(0, accruedInterest - intPaid);
      const status = principalRemaining <= 0 && interestRemaining <= 0 ? 'completed' : 'active';

      await update(ref(db, `loans/${uid}/${existingLoan.id}`), {
        borrowerName: borrowerName.trim(),
        principalAmount: principal,
        principalPaid: prinPaid,
        interestMode,
        perMillionRate: interestMode === 'per_million' ? parseFloat(perMillionRate) || 0 : 0,
        interestRate: interestMode === 'percentage' ? parseFloat(interestRate) || 0 : 0,
        recalcOnRemaining: interestMode !== 'fixed' && Boolean(recalcOnRemaining),
        monthlyInterestAmount,
        startDate: startDate || existingLoan.startDate,
        billingDay,
        nextBillingDate: nextBillingDate || existingLoan.nextBillingDate,
        accruedMonths,
        accruedInterest,
        interestPaid: intPaid,
        isLegacy: Boolean(isLegacy),
        notes: (notes || '').trim(),
        status,
        updatedAt: new Date().toISOString(),
      });
    },
    [uid]
  );

  const deleteLoan = useCallback(
    async (id) => {
      if (!uid || !id) return;
      await Promise.all([
        remove(ref(db, `loans/${uid}/${id}`)),
        remove(ref(db, `loans_history/${uid}/${id}`)),
      ]);
    },
    [uid]
  );

  const accrueOneMonthManual = useCallback(
    async (loan) => {
      if (!uid || !loan) return null;
      const m = computeLoanMetrics(loan);
      const newMonths = m.accruedMonths + 1;
      const newAccrued = Math.round((m.accruedInterest + m.monthlyInterest) * 100) / 100;
      const billingDay = parseInt(loan.billingDay, 10) || 1;
      const nextDate = loan.nextBillingDate
        ? addOneMonthYMD(loan.nextBillingDate, billingDay)
        : addOneMonthYMD(getLocalTodayStr(), billingDay);

      const histRef = push(ref(db, `loans_history/${uid}/${loan.id}`));
      await Promise.all([
        update(ref(db, `loans/${uid}/${loan.id}`), {
          accruedMonths: newMonths,
          accruedInterest: newAccrued,
          nextBillingDate: nextDate,
          status: 'active',
          updatedAt: new Date().toISOString(),
        }),
        set(histRef, {
          id: histRef.key,
          amount: m.monthlyInterest,
          date: getLocalTodayStr(),
          type: 'interest_accrued',
          note: `Interés mensual acumulado manualmente (Mes #${newMonths})`,
          timestamp: new Date().toISOString(),
        }),
      ]);
      return m.monthlyInterest;
    },
    [uid]
  );

  const commitLoanPayment = useCallback(
    async ({
      loan,
      payType,
      totalPaid,
      addInterestPaid,
      addPrincipalPaid,
      accountId,
      payDate,
      payNote,
    }) => {
      if (!uid || !loan) return null;
      const m = computeLoanMetrics(loan);
      const newInterestPaid = Math.round((m.interestPaid + addInterestPaid) * 100) / 100;
      const newPrincipalPaid = Math.round((m.principalPaid + addPrincipalPaid) * 100) / 100;
      const newPrincipalRemaining = Math.max(0, m.principal - newPrincipalPaid);
      const newInterestRemaining = Math.max(0, m.accruedInterest - newInterestPaid);
      const isCompleted = newPrincipalRemaining <= 0 && newInterestRemaining <= 0;

      const account = accountId ? accounts.find((a) => String(a.id) === String(accountId)) : null;
      const accountName = account ? account.name : 'Sin fondo vinculado';

      const typeLabels = {
        interest: 'Pago de Intereses',
        principal: 'Abono a Capital',
        full: 'Liquidación Total del Préstamo',
        split: 'Pago de Intereses + Abono a Capital',
      };

      const tasks = [];
      const historyRef = push(ref(db, `loans_history/${uid}/${loan.id}`));
      let linkedTxId = '';

      if (accountId) {
        const txRef = push(ref(db, `transactions/${uid}`));
        linkedTxId = txRef.key;
        tasks.push(
          set(txRef, {
            id: txRef.key,
            type: 'income',
            amount: totalPaid,
            category: 'other',
            accountId,
            loanId: loan.id,
            loanHistoryId: historyRef.key,
            description: `${typeLabels[payType] || 'Pago préstamo'} - ${loan.borrowerName}${payNote ? ` (${payNote})` : ''}`,
            date: payDate,
            timestamp: new Date().toISOString(),
          })
        );
      }

      tasks.push(
        set(historyRef, {
          id: historyRef.key,
          amount: totalPaid,
          interestPart: addInterestPaid,
          principalPart: addPrincipalPaid,
          accountId: accountId || '',
          accountName,
          transactionId: linkedTxId,
          date: payDate,
          note: payNote || '',
          type:
            payType === 'interest'
              ? 'interest_payment'
              : payType === 'principal'
              ? 'principal_payment'
              : 'full_payment',
          timestamp: new Date().toISOString(),
        })
      );

      tasks.push(
        update(ref(db, `loans/${uid}/${loan.id}`), {
          interestPaid: newInterestPaid,
          principalPaid: newPrincipalPaid,
          status: isCompleted ? 'completed' : 'active',
          updatedAt: new Date().toISOString(),
        })
      );

      await Promise.all(tasks);
      return { isCompleted, totalPaid };
    },
    [uid, accounts]
  );

  const fetchLoanHistory = useCallback(
    async (loanId) => {
      if (!uid || !loanId) return [];
      const snap = await get(ref(db, `loans_history/${uid}/${loanId}`));
      return mapSnapshotList(snap);
    },
    [uid]
  );

  const editLoanHistoryItem = useCallback(
    async ({ loan, item, newDate, newNote, newAmount, newInterestPart, newPrincipalPart }) => {
      if (!uid || !loan || !item) return;
      const m = computeLoanMetrics(loan);
      const isInitialLog = item.type === 'loan_created' || item.type === 'legacy_import';
      const isAccrued = item.type === 'interest_accrued';
      const isPayment =
        item.type === 'interest_payment' ||
        item.type === 'principal_payment' ||
        item.type === 'full_payment';

      const tasks = [];

      if (isInitialLog) {
        tasks.push(
          update(ref(db, `loans_history/${uid}/${loan.id}/${item.id}`), {
            date: newDate,
            note: newNote,
          })
        );
      } else if (isAccrued) {
        const oldAmount = parseFloat(item.amount) || 0;
        const newAccruedInterest = Math.max(
          0,
          Math.round((m.accruedInterest - oldAmount + newAmount) * 100) / 100
        );
        const newInterestRemaining = Math.max(0, newAccruedInterest - m.interestPaid);
        const isCompleted = m.principalRemaining <= 0 && newInterestRemaining <= 0;

        tasks.push(
          update(ref(db, `loans/${uid}/${loan.id}`), {
            accruedInterest: newAccruedInterest,
            status: isCompleted ? 'completed' : 'active',
            updatedAt: new Date().toISOString(),
          })
        );
        tasks.push(
          update(ref(db, `loans_history/${uid}/${loan.id}/${item.id}`), {
            amount: newAmount,
            date: newDate,
            note: newNote,
          })
        );
      } else if (isPayment) {
        const oldParts = getLoanPaymentParts(item);
        const isSplit =
          item.type === 'full_payment' && oldParts.interestPart > 0 && oldParts.principalPart > 0;

        let resolvedInt = 0;
        let resolvedPrin = 0;
        let resolvedTotal;

        if (isSplit) {
          resolvedInt = Math.max(0, parseFloat(newInterestPart) || 0);
          resolvedPrin = Math.max(0, parseFloat(newPrincipalPart) || 0);
          resolvedTotal = Math.round((resolvedInt + resolvedPrin) * 100) / 100;
        } else {
          resolvedTotal = parseFloat(newAmount);
          if (
            item.type === 'interest_payment' ||
            (item.type === 'full_payment' && oldParts.interestPart > 0 && oldParts.principalPart === 0)
          ) {
            resolvedInt = resolvedTotal;
          } else {
            resolvedPrin = resolvedTotal;
          }
        }

        const newInterestPaid = Math.max(
          0,
          Math.round((m.interestPaid - oldParts.interestPart + resolvedInt) * 100) / 100
        );
        const newPrincipalPaid = Math.max(
          0,
          Math.round((m.principalPaid - oldParts.principalPart + resolvedPrin) * 100) / 100
        );

        if (newPrincipalPaid > m.principal) {
          throw new Error(
            `El abono total al capital no puede superar el valor prestado (${formatMoney(m.principal, settings.currency)}).`
          );
        }

        const newPrincipalRemaining = Math.max(0, m.principal - newPrincipalPaid);
        const newInterestRemaining = Math.max(0, m.accruedInterest - newInterestPaid);
        const isCompleted = newPrincipalRemaining <= 0 && newInterestRemaining <= 0;

        tasks.push(
          update(ref(db, `loans/${uid}/${loan.id}`), {
            interestPaid: newInterestPaid,
            principalPaid: newPrincipalPaid,
            status: isCompleted ? 'completed' : 'active',
            updatedAt: new Date().toISOString(),
          })
        );
        tasks.push(
          update(ref(db, `loans_history/${uid}/${loan.id}/${item.id}`), {
            amount: resolvedTotal,
            interestPart: resolvedInt,
            principalPart: resolvedPrin,
            date: newDate,
            note: newNote,
          })
        );

        if (item.transactionId) {
          const meta = getLoanHistoryTypeMeta(item.type);
          tasks.push(
            update(ref(db, `transactions/${uid}/${item.transactionId}`), {
              amount: resolvedTotal,
              date: newDate,
              description: `${meta.typeText} - ${loan.borrowerName}${newNote ? ` (${newNote})` : ''}`,
            })
          );
        }
      }

      await Promise.all(tasks);
    },
    [uid, settings.currency]
  );

  const deleteLoanHistoryItem = useCallback(
    async (loan, item) => {
      if (!uid || !loan || !item) return;
      const m = computeLoanMetrics(loan);
      const tasks = [remove(ref(db, `loans_history/${uid}/${loan.id}/${item.id}`))];

      if (item.type === 'interest_accrued') {
        const amt = parseFloat(item.amount) || 0;
        const newAccruedInterest = Math.max(0, Math.round((m.accruedInterest - amt) * 100) / 100);
        const newAccruedMonths = Math.max(0, m.accruedMonths - 1);
        const newInterestRemaining = Math.max(0, newAccruedInterest - m.interestPaid);
        const isCompleted = m.principalRemaining <= 0 && newInterestRemaining <= 0;

        tasks.push(
          update(ref(db, `loans/${uid}/${loan.id}`), {
            accruedInterest: newAccruedInterest,
            accruedMonths: newAccruedMonths,
            status: isCompleted ? 'completed' : 'active',
            updatedAt: new Date().toISOString(),
          })
        );
      } else if (
        item.type === 'interest_payment' ||
        item.type === 'principal_payment' ||
        item.type === 'full_payment'
      ) {
        const parts = getLoanPaymentParts(item);
        const newInterestPaid = Math.max(
          0,
          Math.round((m.interestPaid - parts.interestPart) * 100) / 100
        );
        const newPrincipalPaid = Math.max(
          0,
          Math.round((m.principalPaid - parts.principalPart) * 100) / 100
        );
        const newPrincipalRemaining = Math.max(0, m.principal - newPrincipalPaid);
        const newInterestRemaining = Math.max(0, m.accruedInterest - newInterestPaid);
        const isCompleted = newPrincipalRemaining <= 0 && newInterestRemaining <= 0;

        tasks.push(
          update(ref(db, `loans/${uid}/${loan.id}`), {
            interestPaid: newInterestPaid,
            principalPaid: newPrincipalPaid,
            status: isCompleted ? 'completed' : 'active',
            updatedAt: new Date().toISOString(),
          })
        );

        if (item.transactionId) {
          tasks.push(remove(ref(db, `transactions/${uid}/${item.transactionId}`)));
        }
      }

      await Promise.all(tasks);
    },
    [uid]
  );

  const exportAllUserData = useCallback(async () => {
    if (!uid) return null;
    const [savHistSnap, debtHistSnap, loanHistSnap] = await Promise.all([
      get(ref(db, `savings_history/${uid}`)),
      get(ref(db, `debts_history/${uid}`)),
      get(ref(db, `loans_history/${uid}`)),
    ]);

    return {
      app: 'Finova',
      exportedAt: new Date().toISOString(),
      user: { uid, email: user?.email || '', displayName: user?.displayName || '' },
      settings,
      accounts,
      transactions,
      budgets,
      savings,
      savings_history: savHistSnap.val() || {},
      debts,
      debts_history: debtHistSnap.val() || {},
      loans,
      loans_history: loanHistSnap.val() || {},
    };
  }, [uid, user, settings, accounts, transactions, budgets, savings, debts, loans]);

  const resetAllUserData = useCallback(async () => {
    if (!uid) return;
    await Promise.all([
      remove(ref(db, `transactions/${uid}`)),
      remove(ref(db, `budgets/${uid}`)),
      remove(ref(db, `savings/${uid}`)),
      remove(ref(db, `savings_history/${uid}`)),
      remove(ref(db, `accounts/${uid}`)),
      remove(ref(db, `debts/${uid}`)),
      remove(ref(db, `debts_history/${uid}`)),
      remove(ref(db, `loans/${uid}`)),
      remove(ref(db, `loans_history/${uid}`)),
    ]);
  }, [uid]);

  return (
    <FinovaContext.Provider
      value={{
        transactions,
        budgets,
        savings,
        accounts,
        debts,
        loans,
        settings,
        dataReady,
        stats,
        financialAlerts,
        markAlertAsRead,
        markAllAlertsAsRead,
        formatCurrency,
        getAccountBalance,
        lockMethod,
        lockEnabled,
        pinEnabled,
        biometricEnabled,
        lockTimeoutSec,
        updateLockTimeout,
        pinCode,
        biometricCredId,
        isAppLocked,
        lockApp,
        unlockApp,
        setupPin,
        setupBiometric,
        verifyBiometricUnlock,
        disableSecurityLock,
        disablePin,
        quickModal,
        openQuickModal,
        closeQuickModal,
        updateSettings,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addTransfer,
        updateTransfer,
        addAccount,
        updateAccount,
        deleteAccount,
        addBudget,
        updateBudget,
        deleteBudget,
        addSavingsGoal,
        updateSavingsGoal,
        deleteSavingsGoal,
        addSavingsTransaction,
        fetchSavingsHistory,
        addDebt,
        updateDebt,
        deleteDebt,
        executeDebtPayment,
        fetchDebtHistory,
        addLoan,
        updateLoan,
        deleteLoan,
        accrueOneMonthManual,
        commitLoanPayment,
        fetchLoanHistory,
        editLoanHistoryItem,
        deleteLoanHistoryItem,
        exportAllUserData,
        resetAllUserData,
      }}
    >
      {children}
    </FinovaContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFinova() {
  const ctx = useContext(FinovaContext);
  if (!ctx) throw new Error('useFinova must be used within a FinovaProvider');
  return ctx;
}
