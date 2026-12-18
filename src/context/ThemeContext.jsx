import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [isDark, setIsDark] = useState(() => {
    const saved = localStorage.getItem('finova_theme') || localStorage.getItem('zenly_theme');
    return saved === 'dark';
  });

  const [isPrivacy, setIsPrivacy] = useState(() => {
    const saved = localStorage.getItem('finova_privacy') ?? localStorage.getItem('zenly_privacy');
    return saved === 'true';
  });

  const [deferredPrompt, setDeferredPrompt] = useState(null);

  useEffect(() => {
    document.body.classList.toggle('dark-theme', isDark);
    localStorage.setItem('finova_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    document.body.classList.toggle('privacy-active', isPrivacy);
    localStorage.setItem('finova_privacy', isPrivacy ? 'true' : 'false');
  }, [isPrivacy]);

  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };
    const handleAppInstalled = () => {
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const toggleTheme = useCallback(() => {
    setIsDark((prev) => !prev);
  }, []);

  const setDarkMode = useCallback((val) => {
    setIsDark(Boolean(val));
  }, []);

  const togglePrivacy = useCallback(() => {
    setIsPrivacy((prev) => !prev);
  }, []);

  const setPrivacyMode = useCallback((val) => {
    setIsPrivacy(Boolean(val));
  }, []);

  const triggerInstallPWA = useCallback(async () => {
    if (!deferredPrompt) return { supported: false, outcome: null };
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
    return { supported: true, outcome };
  }, [deferredPrompt]);

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        toggleTheme,
        setDarkMode,
        isPrivacy,
        togglePrivacy,
        setPrivacyMode,
        canInstallPWA: Boolean(deferredPrompt),
        triggerInstallPWA,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}

