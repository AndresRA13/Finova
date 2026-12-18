import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { ref, update, set, get } from 'firebase/database';
import { auth, db } from '../firebase/config';

const AuthContext = createContext(null);

const DEFAULT_USER_SETTINGS = {
  currency: 'COP',
  language: 'es',
  notifications: true,
  dailySummary: false,
  budgetAlerts: true,
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [avatarIcon, setAvatarIcon] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (currentUser) {
        setUser(currentUser);
        try {
          const snap = await get(ref(db, `users/${currentUser.uid}/avatarIcon`));
          setAvatarIcon(snap.exists() ? snap.val() : null);
        } catch {
          setAvatarIcon(null);
        }
      } else {
        setUser(null);
        setAvatarIcon(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (email, password) => {
    try {
      const res = await signInWithEmailAndPassword(auth, email, password);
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
        createdAt: new Date().toISOString(),
      });
      setUser({ ...cred.user, displayName: cleanName });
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

  const updateUserProfile = useCallback(async ({ name, photoURL, selectedAvatarIcon }) => {
    const current = auth.currentUser;
    if (!current) return { success: false, error: 'Debes iniciar sesión primero.' };

    try {
      const cleanName = (name || '').trim();
      const cleanPhoto = (photoURL || '').trim();
      await updateProfile(current, {
        displayName: cleanName,
        photoURL: cleanPhoto || '',
      });
      await update(ref(db, `users/${current.uid}`), {
        name: cleanName,
        photoURL: cleanPhoto || '',
        avatarIcon: cleanPhoto ? null : selectedAvatarIcon || null,
        updatedAt: new Date().toISOString(),
      });
      setAvatarIcon(cleanPhoto ? null : selectedAvatarIcon || null);
      setUser({ ...current, displayName: cleanName, photoURL: cleanPhoto || '' });
      return { success: true };
    } catch (err) {
      return { success: false, error: err.message };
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

  return (
    <AuthContext.Provider
      value={{
        user,
        avatarIcon,
        loading,
        login,
        register,
        loginWithGoogle,
        resetPassword,
        updateUserProfile,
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

