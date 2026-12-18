import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

const PWAContext = createContext(null);

function detectStandalone() {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function detectIOS() {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isAppleTouchDevice = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isAppleTouchDevice || isIPadOS;
}

export function PWAProvider({ children }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [isStandalone, setIsStandalone] = useState(detectStandalone);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isIOS] = useState(detectIOS);
  const [swReady, setSwReady] = useState(false);
  const [updateAvailable, setUpdateAvailable] = useState(false);

  const registrationRef = useRef(null);
  const waitingWorkerRef = useRef(null);
  const refreshingRef = useRef(false);

  // Track install prompt & standalone display mode
  useEffect(() => {
    const handleBeforeInstall = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    const mediaQuery = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayChange = (e) => {
      setIsStandalone(e.matches || window.navigator.standalone === true);
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    mediaQuery?.addEventListener?.('change', handleDisplayChange);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      mediaQuery?.removeEventListener?.('change', handleDisplayChange);
    };
  }, []);

  // Register Service Worker & detect updates
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return undefined;

    let unmounted = false;
    let currentRegistration = null;

    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    const trackInstalling = (worker) => {
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (
          worker.state === 'installed' &&
          navigator.serviceWorker.controller &&
          !unmounted
        ) {
          waitingWorkerRef.current = worker;
          setUpdateAvailable(true);
        }
      });
    };

    const handleUpdateFound = () => {
      if (currentRegistration?.installing) {
        trackInstalling(currentRegistration.installing);
      }
    };

    const registerSw = async () => {
      try {
        const reg = await navigator.serviceWorker.register('/service-worker.js', {
          scope: '/',
          updateViaCache: 'none',
        });
        if (unmounted) return;
        currentRegistration = reg;
        registrationRef.current = reg;
        setSwReady(true);

        if (reg.waiting && navigator.serviceWorker.controller) {
          waitingWorkerRef.current = reg.waiting;
          setUpdateAvailable(true);
        }

        if (reg.installing) {
          trackInstalling(reg.installing);
        }

        reg.addEventListener('updatefound', handleUpdateFound);
      } catch (err) {
        console.warn('[PWA] Service Worker registration failed:', err);
      }
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    if (document.readyState === 'complete') {
      registerSw();
    } else {
      window.addEventListener('load', registerSw, { once: true });
    }

    return () => {
      unmounted = true;
      window.removeEventListener('load', registerSw);
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      currentRegistration?.removeEventListener('updatefound', handleUpdateFound);
    };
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

  const applyUpdate = useCallback(() => {
    const waiting = waitingWorkerRef.current || registrationRef.current?.waiting;
    if (waiting) {
      waiting.postMessage({ type: 'SKIP_WAITING' });
    } else {
      window.location.reload();
    }
  }, []);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
  }, []);

  const checkForUpdates = useCallback(async () => {
    const reg = registrationRef.current;
    if (!reg) return { checked: false, updated: false };
    try {
      await reg.update();
      if (reg.waiting && navigator.serviceWorker.controller) {
        waitingWorkerRef.current = reg.waiting;
        setUpdateAvailable(true);
        return { checked: true, updated: true };
      }
      return { checked: true, updated: false };
    } catch {
      return { checked: false, updated: false };
    }
  }, []);

  return (
    <PWAContext.Provider
      value={{
        canInstallPWA: Boolean(deferredPrompt) && !isStandalone,
        isStandalone,
        isOnline,
        isIOS,
        swReady,
        updateAvailable,
        triggerInstallPWA,
        applyUpdate,
        dismissUpdate,
        checkForUpdates,
      }}
    >
      {children}
    </PWAContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function usePWA() {
  const ctx = useContext(PWAContext);
  if (!ctx) throw new Error('usePWA must be used within a PWAProvider');
  return ctx;
}

