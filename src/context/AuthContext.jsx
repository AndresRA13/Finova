import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  EmailAuthProvider,
  signInWithPopup,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  updateProfile,
  updatePassword,
  deleteUser,
} from 'firebase/auth';
import { ref, update, set, get, remove } from 'firebase/database';
import { auth, db } from '../firebase/config';
import { detectBrowserTimezone, detectDeviceInfo } from '../utils/profile';

const AuthContext = createContext(null);

const DEFAULT_USER_SETTINGS = {
  currency: 'COP',
  language: 'es',
  notifications: true,
  dailySummary: false,
  budgetAlerts: true,
};

const EMPTY_PROFILE = {
  phone: '',
  country: 'Colombia',
  timezone: detectBrowserTimezone(),
  occupation: '',
  bio: '',
  financialGoal: '',
  bannerTheme: 'emerald',
  customPhoto: '',
};

function snapshotAuthUser(fbUser, overrides = {}) {
  if (!fbUser) return null;
  return {
    uid: fbUser.uid,
    email: fbUser.email || '',
    displayName: overrides.displayName ?? fbUser.displayName ?? '',
    photoURL: overrides.photoURL ?? fbUser.photoURL ?? '',
    emailVerified: Boolean(fbUser.emailVerified),
    metadata: {
      creationTime: fbUser.metadata?.creationTime || '',
      lastSignInTime: fbUser.metadata?.lastSignInTime || '',
    },
    providerData: Array.isArray(fbUser.providerData)
      ? fbUser.providerData.map((p) => ({
          providerId: p.providerId,
          email: p.email || '',
        }))
      : [],
  };
}

async function appendLoginHistory(uid, method) {
  if (!uid) return [];
  const info = detectDeviceInfo();
  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    method,
    deviceType: info.deviceType,
    label: info.label,
  };
  try {
    const snap = await get(ref(db, `users/${uid}/loginHistory`));
    const current = Array.isArray(snap.val()) ? snap.val() : [];
    const next = [entry, ...current].slice(0, 10);
    await set(ref(db, `users/${uid}/loginHistory`), next);
    return next;
  } catch {
    return [];
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [avatarIcon, setAvatarIcon] = useState(null);
  const [profileData, setProfileData] = useState(EMPTY_PROFILE);
  const [loginHistory, setLoginHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(snapshotAuthUser(currentUser));
        try {
          const [iconSnap, profileSnap, historySnap] = await Promise.all([
            get(ref(db, `users/${currentUser.uid}/avatarIcon`)),
            get(ref(db, `users/${currentUser.uid}/profile`)),
            get(ref(db, `users/${currentUser.uid}/loginHistory`)),
          ]);
          setAvatarIcon(iconSnap.exists() ? iconSnap.val() : null);
          setProfileData(
            profileSnap.exists() ? { ...EMPTY_PROFILE, ...profileSnap.val() } : EMPTY_PROFILE
          );
          const hist = historySnap.exists() && Array.isArray(historySnap.val())
            ? historySnap.val()
            : [];
          setLoginHistory(hist);
        } catch {
          setAvatarIcon(null);
          setProfileData(EMPTY_PROFILE);
          setLoginHistory([]);
        }
      } else {
        setUser(null);
        setAvatarIcon(null);
        setProfileData(EMPTY_PROFILE);
        setLoginHistory([]);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
      const nextHistory = await appendLoginHistory(res.user.uid, 'Correo');
      if (nextHistory.length > 0) setLoginHistory(nextHistory);
      return { success: true, user: res.user };
    } catch (err) {
      let msg = err.message || 'No se pudo iniciar sesión.';
      if (
        err.code === 'auth/invalid-credential' ||
        err.code === 'auth/wrong-password' ||
        err.code === 'auth/user-not-found'
      ) {
        msg = 'Correo o contraseña incorrectos.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Demasiados intentos fallidos. Intenta más tarde.';
      }
      return { success: false, error: msg };
    }
  }, []);

  const register = useCallback(async (name, email, password) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const cleanName = (name || '').trim() || email.split('@')[0];
      await updateProfile(cred.user, { displayName: cleanName });
      await set(ref(db, `users/${cred.user.uid}`), {
        name: cleanName,
        email,
        settings: DEFAULT_USER_SETTINGS,
        profile: EMPTY_PROFILE,
        createdAt: new Date().toISOString(),
      });
      const nextHistory = await appendLoginHistory(cred.user.uid, 'Registro');
      setLoginHistory(nextHistory);
      setUser(snapshotAuthUser(cred.user, { displayName: cleanName }));
      return { success: true, user: cred.user };
    } catch (err) {
      let msg = err.message;
      if (err.code === 'auth/email-already-in-use') {
        msg = 'Este correo electrónico ya está registrado.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'La contraseña debe tener al menos 6 caracteres.';
      }
      return { success: false, error: msg };
    }
  }, []);

  const loginWithGoogle = useCallback(async () => {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const u = result.user;
      await update(ref(db, `users/${u.uid}`), {
        name: u.displayName || u.email?.split('@')[0] || 'Usuario',
        email: u.email || '',
        photoURL: u.photoURL || '',
        lastLogin: new Date().toISOString(),
      });
      const nextHistory = await appendLoginHistory(u.uid, 'Google');
      if (nextHistory.length > 0) setLoginHistory(nextHistory);
      return { success: true, user: u };
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        return { success: false, cancelled: true };
      }
      let userMsg = err.message;
      if (
        err.code === 'auth/operation-not-supported-in-this-environment' ||
        window.location.protocol === 'file:'
      ) {
        userMsg =
          'Para iniciar sesión con Google debes abrir la app mediante http://localhost o un servidor web seguro (HTTPS).';
      } else if (err.code === 'auth/unauthorized-domain') {
        userMsg = `El dominio actual (${window.location.hostname}) no está autorizado en Firebase Authentication -> Authorized domains.`;
      } else if (
        err.code === 'auth/configuration-not-found' ||
        err.code === 'auth/admin-restricted-operation'
      ) {
        userMsg = 'El proveedor Google debe estar habilitado en Firebase Authentication.';
      }
      return { success: false, error: userMsg, code: err.code };
    }
  }, []);

  const resetPassword = useCallback(async (email) => {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const sendVerificationEmail = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return { success: false, error: 'Debes iniciar sesión primero.' };
    if (current.emailVerified) return { success: true, alreadyVerified: true };
    try {
      await sendEmailVerification(current);
      return { success: true };
    } catch (err) {
      let msg = err.message || 'No se pudo enviar el correo de verificación.';
      if (err.code === 'auth/too-many-requests') {
        msg = 'Ya enviaste un correo recientemente. Espera unos minutos e intenta de nuevo.';
      }
      return { success: false, error: msg };
    }
  }, []);

  const refreshAuthUser = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) return { success: false };
    try {
      await current.reload();
      setUser(snapshotAuthUser(auth.currentUser));
      return { success: true, emailVerified: Boolean(auth.currentUser?.emailVerified) };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const updateUserProfile = useCallback(
    async ({
      name,
      photoURL,
      customPhoto,
      selectedAvatarIcon,
      phone,
      country,
      timezone,
      occupation,
      bio,
      financialGoal,
      bannerTheme,
    }) => {
      const current = auth.currentUser;
      if (!current) return { success: false, error: 'Debes iniciar sesión primero.' };

      try {
        const cleanName = (name || '').trim();
        const cleanExternalPhoto = (photoURL || '').trim();
        const validAuthPhoto = /^https?:\/\//i.test(cleanExternalPhoto) ? cleanExternalPhoto : '';
        const cleanCustomPhoto = (customPhoto || '').trim();
        const hasAnyPhoto = Boolean(cleanCustomPhoto || validAuthPhoto);

        await updateProfile(current, {
          displayName: cleanName,
          photoURL: validAuthPhoto,
        });

        const nextProfile = {
          phone: (phone || '').trim(),
          country: (country || '').trim(),
          timezone: (timezone || '').trim() || detectBrowserTimezone(),
          occupation: (occupation || '').trim(),
          bio: (bio || '').trim(),
          financialGoal: (financialGoal || '').trim(),
          bannerTheme: bannerTheme || 'emerald',
          customPhoto: cleanCustomPhoto,
        };

        await update(ref(db, `users/${current.uid}`), {
          name: cleanName,
          photoURL: validAuthPhoto,
          avatarIcon: hasAnyPhoto ? null : selectedAvatarIcon || null,
          profile: nextProfile,
          updatedAt: new Date().toISOString(),
        });

        setAvatarIcon(hasAnyPhoto ? null : selectedAvatarIcon || null);
        setProfileData(nextProfile);
        setUser(snapshotAuthUser(current, { displayName: cleanName, photoURL: validAuthPhoto }));
        return { success: true };
      } catch (err) {
        return { success: false, error: err.message };
      }
    },
    []
  );

  const changePasswordWithCurrent = useCallback(async ({ currentPassword, newPassword }) => {
    const current = auth.currentUser;
    if (!current || !current.email) {
      return { success: false, error: 'No hay una sesión activa con correo y contraseña.' };
    }
    try {
      const credential = EmailAuthProvider.credential(current.email, currentPassword);
      await reauthenticateWithCredential(current, credential);
      await updatePassword(current, newPassword);
      return { success: true };
    } catch (err) {
      let msg = err.message || 'No se pudo actualizar la contraseña.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'La contraseña actual no es correcta.';
      } else if (err.code === 'auth/weak-password') {
        msg = 'La nueva contraseña debe tener al menos 6 caracteres.';
      } else if (err.code === 'auth/too-many-requests') {
        msg = 'Demasiados intentos. Intenta nuevamente más tarde.';
      }
      return { success: false, error: msg };
    }
  }, []);

  const deleteUserAccount = useCallback(async ({ currentPassword } = {}) => {
    const current = auth.currentUser;
    if (!current) return { success: false, error: 'No hay una sesión activa.' };

    const providers = (current.providerData || []).map((p) => p.providerId);
    const usesPassword = providers.includes('password');
    const usesGoogle = providers.includes('google.com');

    try {
      if (usesPassword && currentPassword) {
        const cred = EmailAuthProvider.credential(current.email, currentPassword);
        await reauthenticateWithCredential(current, cred);
      } else if (usesGoogle && !usesPassword) {
        await reauthenticateWithPopup(current, new GoogleAuthProvider());
      } else if (usesPassword && !currentPassword) {
        return { success: false, error: 'Ingresa tu contraseña actual para confirmar.' };
      }

      const uid = current.uid;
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
        remove(ref(db, `users/${uid}`)),
      ]);

      await deleteUser(current);

      localStorage.removeItem('finova_lock_method');
      localStorage.removeItem('finova_pin_enabled');
      localStorage.removeItem('finova_pin_code');
      localStorage.removeItem('finova_biometric_cred_id');
      localStorage.removeItem('finova_lock_timeout_sec');
      localStorage.removeItem('zenly_pin_enabled');
      localStorage.removeItem('zenly_pin_code');

      return { success: true };
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user' || err.code === 'auth/cancelled-popup-request') {
        return { success: false, cancelled: true };
      }
      let msg = err.message || 'No se pudo eliminar la cuenta.';
      if (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'La contraseña ingresada no es correcta.';
      } else if (err.code === 'auth/requires-recent-login') {
        msg = 'Por seguridad, vuelve a iniciar sesión e intenta eliminar tu cuenta de nuevo.';
      }
      return { success: false, error: msg };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await signOut(auth);
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }, []);

  const effectivePhotoURL = (profileData.customPhoto || user?.photoURL || '').trim();

  return (
    <AuthContext.Provider
      value={{
        user,
        avatarIcon,
        profileData,
        effectivePhotoURL,
        loginHistory,
        loading,
        login,
        register,
        loginWithGoogle,
        resetPassword,
        sendVerificationEmail,
        refreshAuthUser,
        updateUserProfile,
        changePasswordWithCurrent,
        deleteUserAccount,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
