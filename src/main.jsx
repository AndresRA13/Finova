import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App.jsx';
import { ThemeProvider } from './context/ThemeContext';
import { PWAProvider } from './context/PWAContext';
import { ConfirmProvider } from './context/ConfirmContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { FinovaProvider } from './context/FinovaContext';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <PWAProvider>
          <ConfirmProvider>
            <ToastProvider>
              <AuthProvider>
                <FinovaProvider>
                  <App />
                </FinovaProvider>
              </AuthProvider>
            </ToastProvider>
          </ConfirmProvider>
        </PWAProvider>
      </ThemeProvider>
    </BrowserRouter>
  </StrictMode>
);
