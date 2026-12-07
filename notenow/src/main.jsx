import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { applyEcosystemTheme, readEcosystemTheme } from '@shared/utils/themeSync.mjs';
import '@shared/styles/ecosystemTheme.css';
import './index.css';

applyEcosystemTheme(readEcosystemTheme(['nn_theme_v2', 'nn_theme'], 'light'));

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/note/sw.js', { scope: '/note/' })
      .catch((error) => {
        console.error('Service worker registration failed:', error);
      });
  });
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </ErrorBoundary>
  </React.StrictMode>,
);
