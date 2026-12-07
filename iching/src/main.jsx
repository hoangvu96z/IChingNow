import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { applyEcosystemTheme, readEcosystemTheme } from '@shared/utils/themeSync.mjs'
import '@shared/styles/ecosystemTheme.css'
import './index.css'
import App from './App.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'

applyEcosystemTheme(readEcosystemTheme('iching_theme', 'light'))

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/kinhdich/sw.js', { scope: '/kinhdich/' })
      .catch((error) => {
        console.error('Service worker registration failed:', error);
      });
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </LanguageProvider>
  </StrictMode>,
)
