import React, { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import AppRoutes from './routes/AppRoutes';
import BackendConnectionBanner from './components/common/BackendConnectionBanner';
import RouteSynchronizer from './components/common/RouteSynchronizer';
import ErrorBoundary from './components/common/ErrorBoundary';
import { initUIErrorMonitoring } from './services/uiErrorMonitoringService';

export default function App() {
  useEffect(() => {
    initUIErrorMonitoring();
  }, []);

  return (
    <BrowserRouter>
      <RouteSynchronizer />
      <NotificationProvider>
        <AuthProvider>
          <BackendConnectionBanner />
          <ErrorBoundary>
            <AppRoutes />
          </ErrorBoundary>
        </AuthProvider>
      </NotificationProvider>
    </BrowserRouter>
  );
}
