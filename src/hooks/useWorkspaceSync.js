import { useEffect, useRef, useState, useCallback } from 'react';

const STORAGE_PREFIX = 'sq_design_recovery_';

export default function useWorkspaceSync({ taskId, studioDoc, onRemoteSync, onConflictResolved }) {
  const [wsStatus, setWsStatus] = useState('connecting'); // connecting | connected | offline
  const wsRef = useRef(null);
  const versionRef = useRef(1);
  const pendingOpsRef = useRef([]);
  const reconnectTimerRef = useRef(null);
  const backoffRef = useRef(1000);

  const storageKey = taskId ? `${STORAGE_PREFIX}${taskId}` : null;

  // Recover unsaved local work on mount
  const getRecoveredDoc = useCallback(() => {
    if (!storageKey) return null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed?.doc || null;
    } catch {
      return null;
    }
  }, [storageKey]);

  const persistLocalBackup = useCallback((doc) => {
    if (!storageKey || !doc) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ doc, savedAt: Date.now() }));
    } catch {}
  }, [storageKey]);

  const clearLocalBackup = useCallback(() => {
    if (!storageKey) return;
    try {
      localStorage.removeItem(storageKey);
    } catch {}
  }, [storageKey]);

  const flushPendingOps = useCallback(() => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN || pendingOpsRef.current.length === 0) return;

    const ops = pendingOpsRef.current.splice(0, pendingOpsRef.current.length);
    ws.send(JSON.stringify({
      type: 'PATCH',
      baseVersion: versionRef.current,
      ops,
      fallbackDoc: studioDoc
    }));
  }, [studioDoc]);

  const sendIncrementalPatch = useCallback((ops, latestDoc) => {
    persistLocalBackup(latestDoc);
    if (!ops || ops.length === 0) return;

    pendingOpsRef.current.push(...ops);
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      flushPendingOps();
    }
  }, [persistLocalBackup, flushPendingOps]);

  useEffect(() => {
    if (!taskId) return;
    const token = localStorage.getItem('token') || sessionStorage.getItem('token');
    if (!token) {
      setWsStatus('offline');
      return;
    }

    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const apiBase = import.meta.env.VITE_API_URL || '';
      let wsHost = window.location.host;
      if (apiBase.startsWith('http')) {
        try {
          wsHost = new URL(apiBase).host;
        } catch {}
      } else if (window.location.port === '5173') {
        wsHost = `${window.location.hostname}:5000`;
      }

      const wsUrl = `${proto}//${wsHost}/ws/workspace?token=${encodeURIComponent(token)}&taskId=${encodeURIComponent(taskId)}`;
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        if (cancelled) return;
        backoffRef.current = 1000;
        setWsStatus('connected');
        ws.send(JSON.stringify({ type: 'INIT_DOC', doc: studioDoc, version: versionRef.current }));
        flushPendingOps();
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'CONNECTED' || msg.type === 'ACK') {
            if (msg.version) versionRef.current = msg.version;
          } else if (msg.type === 'CONFLICT' && msg.doc) {
            versionRef.current = msg.version;
            onConflictResolved?.(msg.doc);
          } else if (msg.type === 'REMOTE_PATCH' && Array.isArray(msg.ops)) {
            if (msg.version) versionRef.current = msg.version;
            onRemoteSync?.(msg.ops);
          }
        } catch {}
      };

      ws.onclose = () => {
        if (cancelled) return;
        setWsStatus('offline');
        const delay = Math.min(backoffRef.current, 15000);
        backoffRef.current *= 2;
        reconnectTimerRef.current = setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimerRef.current) clearTimeout(reconnectTimerRef.current);
      if (wsRef.current) wsRef.current.close();
    };
  }, [taskId]);

  return {
    wsStatus,
    sendIncrementalPatch,
    getRecoveredDoc,
    clearLocalBackup
  };
}
