import React from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from '@shared/context/AuthContext.jsx';
import { applyEcosystemTheme, readEcosystemTheme } from '@shared/utils/themeSync.mjs';
import '@shared/styles/ecosystemTheme.css';
import App from './App.jsx';
import './styles.css';

applyEcosystemTheme(readEcosystemTheme('spiritnow_theme', 'light'));

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>,
);
