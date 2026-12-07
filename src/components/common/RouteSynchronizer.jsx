import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api from '../../api/client';

/**
 * RouteSynchronizer
 * - Supports Capacitor Android back button without unexpected app exits
 * - Guarantees seamless browser back and forward navigation under HashRouter
 * - Tracks lightweight site visits for Admin Live Site Visitors analytics
 */
export default function RouteSynchronizer() {
  const navigate = useNavigate();
  const location = useLocation();

  // Lightweight site visit tracker on route navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      let sid = sessionStorage.getItem('sq_visitor_session_id');
      if (!sid) {
        sid = `sq_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem('sq_visitor_session_id', sid);
      }

      let userObj = null;
      try {
        const rawUser = localStorage.getItem('cq_user') || localStorage.getItem('user');
        if (rawUser) userObj = JSON.parse(rawUser);
      } catch {}

      api.post('/contact/visit', {
        sessionId: sid,
        pagePath: location.pathname || '/',
        pageTitle: document.title || 'STACK QUEUE',
        referrer: document.referrer || 'Direct',
        userId: userObj?._id || userObj?.id || null,
        userName: userObj?.name || '',
        userEmail: userObj?.email || '',
        userRole: userObj?.role || 'guest'
      }).catch(() => {});
    } catch {
      // Never block UI navigation on analytics failure
    }
  }, [location.pathname]);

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
