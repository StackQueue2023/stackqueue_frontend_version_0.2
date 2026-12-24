import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, CheckCircle2, AlertTriangle, Info, ShieldCheck } from 'lucide-react';

const NotificationContext = createContext();

function formatNotificationInput(msg, options = {}) {
  let message = '';
  let title = options.title || '';
  let type = options.type || '';

  if (typeof msg === 'object' && msg !== null) {
    message = msg.message || msg.msg || JSON.stringify(msg);
    title = msg.title || title;
    type = msg.type || type;
  } else {
    message = String(msg || '');
  }

  if (message.includes('E11000 duplicate key error') || message.includes('dup key:')) {
    const keyValMatch =
      message.match(/dup key:\s*\{\s*(\w+):\s*"([^"]+)"\s*\}/) ||
      message.match(/dup key:\s*\{\s*(\w+):\s*([^\s}]+)\s*\}/);
    if (keyValMatch) {
      const field = keyValMatch[1];
      const val = keyValMatch[2];
      const fieldLabel = field.charAt(0).toUpperCase() + field.slice(1);
      if (message.includes('colleges')) {
        message = `College ${fieldLabel} '${val}' already exists. Please enter a unique ${field}.`;
      } else if (message.includes('batches')) {
        message = `Batch ${fieldLabel} '${val}' already exists. Please enter a unique ${field}.`;
      } else {
        message = `${fieldLabel} '${val}' already exists. Please enter a unique ${field}.`;
      }
    } else {
      message = 'Record already exists. Please enter a unique value.';
    }
  }

  // Strip leading checkmark/icon prefixes added for legacy browser alerts
  message = message.replace(/^[✓✔✅⚠️❌]+\s*/u, '');

  if (!type) {
    const lower = message.toLowerCase();
    if (
      lower.includes('success') ||
      lower.includes('created') ||
      lower.includes('published') ||
      lower.includes('submitted') ||
      lower.includes('saved') ||
      lower.includes('verified') ||
      lower.includes('approved') ||
      lower.includes('recorded')
    ) {
      type = 'success';
    } else if (
      lower.includes('failed') ||
      lower.includes('error') ||
      lower.includes('invalid') ||
      lower.includes('cannot') ||
      lower.includes('please enter') ||
      lower.includes('is required') ||
      lower.includes('are required') ||
      lower.includes('already exists') ||
      lower.includes('must equal') ||
      lower.includes('not available')
    ) {
      type = 'error';
    } else {
      type = 'info';
    }
  }

  if (!title) {
    title =
      type === 'success'
        ? 'Success'
        : type === 'error'
          ? 'Action Failed'
          : type === 'warning'
            ? 'Notice'
            : 'Information';
  }

  return { title, message, type };
}

export function NotificationProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
  const confirmResolverRef = useRef(null);
  const toastTimersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const timer = toastTimersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (msg, options = {}) => {
      const parsed = formatNotificationInput(msg, options);
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      const duration = typeof options.duration === 'number' ? options.duration : 4500;

      setToasts((prev) => [...prev.slice(-3), { id, ...parsed }]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        toastTimersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  const showNotification = useCallback(
    (msg, options = {}) => {
      return showToast(msg, options);
    },
    [showToast]
  );

  const closeNotification = useCallback(() => {
    setToasts([]);
  }, []);

  const showConfirm = useCallback((options = {}) => {
    const config =
      typeof options === 'string'
        ? { message: options }
        : options || {};

    return new Promise((resolve) => {
      if (confirmResolverRef.current) {
        confirmResolverRef.current(false);
      }
      confirmResolverRef.current = resolve;
      setConfirmState({
        title: config.title || 'Confirm Action',
        subtitle: config.subtitle || '',
        message: config.message || '',
        details: Array.isArray(config.details) ? config.details : null,
        confirmText: config.confirmText || 'Confirm',
        cancelText: config.cancelText || 'Cancel',
        type: config.type || 'primary'
      });
    });
  }, []);

  const handleConfirmResolve = useCallback((result) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolver) resolver(result);
  }, []);

  useEffect(() => {
    if (!confirmState) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        handleConfirmResolve(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmState, handleConfirmResolve]);

  useEffect(() => {
    const originalAlert = window.alert;
    window.alert = (message) => {
      showToast(message);
    };
    return () => {
      window.alert = originalAlert;
    };
  }, [showToast]);

  useEffect(() => {
    const timers = toastTimersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  const toastHelpers = {
    success: (title, message, options = {}) =>
      showToast(message || title, { ...options, title: message ? title : 'Success', type: 'success' }),
    error: (title, message, options = {}) =>
      showToast(message || title, { ...options, title: message ? title : 'Error', type: 'error' }),
    info: (title, message, options = {}) =>
      showToast(message || title, { ...options, title: message ? title : 'Information', type: 'info' }),
    warning: (title, message, options = {}) =>
      showToast(message || title, { ...options, title: message ? title : 'Notice', type: 'warning' })
  };

  const toastContainer =
    toasts.length > 0 && (
      <div
        className="fixed top-4 right-4 left-4 sm:left-auto z-[100002] flex flex-col gap-3 sm:w-[390px] pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const isSuccess = t.type === 'success';
          const isError = t.type === 'error';
          const isWarning = t.type === 'warning';
          return (
            <div
              key={t.id}
              className="pointer-events-auto bg-white border border-slate-200/90 rounded-2xl shadow-2xl shadow-purple-900/10 p-4 flex items-start gap-3.5 relative overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
              role="status"
            >
              <div
                className={`absolute left-0 top-0 bottom-0 w-1.5 ${
                  isSuccess
                    ? 'bg-gradient-to-b from-blue-600 to-purple-600'
                    : isError
                      ? 'bg-gradient-to-b from-rose-500 to-pink-600'
                      : isWarning
                        ? 'bg-gradient-to-b from-amber-500 to-orange-500'
                        : 'bg-gradient-to-b from-blue-500 to-indigo-600'
                }`}
              />
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                  isSuccess
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                    : isError
                      ? 'bg-rose-50 border-rose-200 text-rose-600'
                      : isWarning
                        ? 'bg-amber-50 border-amber-200 text-amber-600'
                        : 'bg-blue-50 border-blue-200 text-blue-600'
                }`}
              >
                {isSuccess ? (
                  <CheckCircle2 className="w-5 h-5" />
                ) : isError || isWarning ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <Info className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 min-w-0 pr-5">
                <h4 className="text-sm font-bold text-slate-900 leading-snug">
                  {t.title}
                </h4>
                {t.message && (
                  <p className="text-xs font-medium text-slate-600 mt-0.5 leading-relaxed whitespace-pre-line break-words">
                    {t.message}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="absolute top-3 right-3 p-1 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                aria-label="Dismiss notification"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    );

  const confirmModal =
    confirmState && (
      <div
        className="fixed inset-0 z-[100001] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4"
        onClick={() => handleConfirmResolve(false)}
        role="dialog"
        aria-modal="true"
      >
        <div
          className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-150"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600" />

          <button
            type="button"
            onClick={() => handleConfirmResolve(false)}
            className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="p-6">
            <div className="flex items-start gap-3.5 pr-6">
              <div
                className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${
                  confirmState.type === 'danger'
                    ? 'bg-rose-50 border-rose-200 text-rose-600'
                    : confirmState.type === 'warning'
                      ? 'bg-amber-50 border-amber-200 text-amber-600'
                      : 'bg-gradient-to-br from-blue-50 to-purple-50 border-purple-200 text-purple-600'
                }`}
              >
                {confirmState.type === 'danger' || confirmState.type === 'warning' ? (
                  <AlertTriangle className="w-5 h-5" />
                ) : (
                  <ShieldCheck className="w-5 h-5" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-base font-extrabold text-slate-900 leading-snug">
                  {confirmState.title}
                </h3>
                {confirmState.subtitle && (
                  <p className="text-xs font-semibold text-purple-700 mt-0.5">
                    {confirmState.subtitle}
                  </p>
                )}
              </div>
            </div>

            {confirmState.message && (
              <p className="text-xs sm:text-sm font-medium text-slate-600 mt-4 leading-relaxed whitespace-pre-line">
                {confirmState.message}
              </p>
            )}

            {confirmState.details && confirmState.details.length > 0 && (
              <div className="mt-4 rounded-xl border border-purple-100 bg-gradient-to-br from-slate-50 to-purple-50/40 p-3.5 space-y-2">
                {confirmState.details.map((row, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between gap-3 text-xs ${
                      row.highlight ? 'pt-2 border-t border-purple-200/70 font-bold text-slate-900' : 'text-slate-600'
                    }`}
                  >
                    <span className="font-medium">{row.label}</span>
                    <span className={`font-bold text-right ${row.highlight ? 'text-purple-700' : 'text-slate-900'}`}>
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 mt-6">
              <button
                type="button"
                onClick={() => handleConfirmResolve(false)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
              >
                {confirmState.cancelText}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmResolve(true)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs text-white shadow-md transition cursor-pointer ${
                  confirmState.type === 'danger'
                    ? 'bg-gradient-to-r from-rose-600 to-pink-600 hover:from-rose-700 hover:to-pink-700 shadow-rose-500/20'
                    : 'bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-purple-500/25'
                }`}
              >
                {confirmState.confirmText}
              </button>
            </div>
          </div>
        </div>
      </div>
    );

  return (
    <NotificationContext.Provider
      value={{
        showNotification,
        closeNotification,
        showToast,
        dismissToast,
        toast: toastHelpers,
        showConfirm
      }}
    >
      {children}
      {typeof document !== 'undefined' && toastContainer ? createPortal(toastContainer, document.body) : toastContainer}
      {typeof document !== 'undefined' && confirmModal ? createPortal(confirmModal, document.body) : confirmModal}
    </NotificationContext.Provider>
  );
}

export const useNotification = () => useContext(NotificationContext);
