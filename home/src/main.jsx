import React from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from '@shared/context/AuthContext.jsx';
import { applyEcosystemTheme, readEcosystemTheme } from '@shared/utils/themeSync.mjs';
import '@shared/styles/ecosystemTheme.css';
import './styles.css';
import App from './App.jsx';

const initialTheme = readEcosystemTheme(['spiritnow_theme', 'tuvinow_theme', 'iching_theme'], 'light');
applyEcosystemTheme(initialTheme);

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>,
);
