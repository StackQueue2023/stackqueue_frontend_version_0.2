import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { initUIErrorMonitoring } from './services/uiErrorMonitoringService'
import { attemptControlledChunkReload } from './utils/lazyWithRetry'

// Initialize real-time UI loading failure and runtime error monitoring
initUIErrorMonitoring();

// Recover gracefully when Vite encounters a stale/missing dynamic chunk after deployment
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    event.preventDefault();
    attemptControlledChunkReload(event?.payload || new Error('Vite preload error'));
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
