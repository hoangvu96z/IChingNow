import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { applyEcosystemTheme, readEcosystemTheme } from '@shared/utils/themeSync.mjs'
import '@shared/styles/ecosystemTheme.css'
import './index.css'

applyEcosystemTheme(readEcosystemTheme('twm_theme', 'light'))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
