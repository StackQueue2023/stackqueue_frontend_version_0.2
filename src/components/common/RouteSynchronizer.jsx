import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * RouteSynchronizer
 * - Supports Capacitor Android back button without unexpected app exits
 * - Guarantees seamless browser back and forward navigation under HashRouter
 */
export default function RouteSynchronizer() {
  const navigate = useNavigate();

  // Capacitor Android Hardware Back Button Listener
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let cleanupListener = null;

    const setupCapacitorBackButton = async () => {
      try {
        const capacitor = window.Capacitor;
        if (capacitor && capacitor.Plugins && capacitor.Plugins.App) {
          const { App } = capacitor.Plugins;
          if (typeof App.addListener === 'function') {
            const listenerHandle = await App.addListener('backButton', ({ canGoBack }) => {
              const hashPath = window.location.hash ? window.location.hash.replace(/^#/, '') : '';
              const path = hashPath || window.location.pathname || '/';
              const isRootPage = path === '/' || path === '/login';

              if (isRootPage) {
                // Exit app gracefully from root or login
                App.exitApp();
              } else if (canGoBack || window.history.length > 1) {
                window.history.back();
              } else {
                navigate('/', { replace: true });
              }
            });

            cleanupListener = () => {
              if (listenerHandle && typeof listenerHandle.remove === 'function') {
                listenerHandle.remove();
              }
            };
          }
        }
      } catch (e) {
        console.warn('[Capacitor BackButton Listener Init Warning]:', e);
      }
    };

    setupCapacitorBackButton();

    return () => {
      if (cleanupListener) cleanupListener();
    };
  }, [navigate]);

  return null;
}
