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

  useEffect(() => {
    document.body.classList.toggle('dark-theme', isDark);
    localStorage.setItem('finova_theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  useEffect(() => {
    document.body.classList.toggle('privacy-active', isPrivacy);
    localStorage.setItem('finova_privacy', isPrivacy ? 'true' : 'false');
  }, [isPrivacy]);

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

  return (
    <ThemeContext.Provider
      value={{
        isDark,
        toggleTheme,
        setDarkMode,
        isPrivacy,
        togglePrivacy,
        setPrivacyMode,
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
