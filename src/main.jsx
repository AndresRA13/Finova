import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { FinovaProvider } from './context/FinovaContext';

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js', { scope: '/' })
      .catch((err) => console.warn('[PWA] Service Worker registration failed:', err));
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <ConfirmProvider>
          <ToastProvider>
            <AuthProvider>
              <FinovaProvider>
                <App />
              </FinovaProvider>
            </AuthProvider>
          </ToastProvider>
        </ConfirmProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
