import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { db } from '../database/db';
import { synchronizePendingReports } from '../services/syncService';

const ConnectivityContext = createContext(null);

export function ConnectivityProvider({ children }) {
  const [isBrowserOnline, setIsBrowserOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [isBackendReachable, setIsBackendReachable] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncProgress, setSyncProgress] = useState(null); // { total, processed, current }
  const [lastSyncResult, setLastSyncResult] = useState(null);
  const [lastHeartbeatTime, setLastHeartbeatTime] = useState(Date.now());

  const isSyncingRef = useRef(false);

  // Check pending count in IndexedDB
  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await db.syncQueue.count();
      setPendingCount(count);
      return count;
    } catch (e) {
      console.warn('Failed to query syncQueue:', e);
      return 0;
    }
  }, []);

  // Check actual backend reachability
  const checkBackendHealth = useCallback(async () => {
    try {
      const res = await api.checkHealth();
      const healthy = res && (res.status === 'online' || res.status === 'degraded');
      setIsBackendReachable(healthy);
      setLastHeartbeatTime(Date.now());
      return healthy;
    } catch (err) {
      setIsBackendReachable(false);
      return false;
    }
  }, []);

  // Trigger foreground synchronization
  const triggerSync = useCallback(
    async (force = false) => {
      if (isSyncingRef.current) return;

      const count = await refreshPendingCount();
      if (count === 0 && !force) return;

      // First check if backend is reachable
      const reachable = await checkBackendHealth();
      if (!reachable) {
        console.log('[Connectivity] Sync skipped: backend is currently unreachable.');
        return;
      }

      try {
        isSyncingRef.current = true;
        setIsSyncing(true);

        const result = await synchronizePendingReports((progress) => {
          setSyncProgress(progress);
        });

        setLastSyncResult(result);
        await refreshPendingCount();
      } catch (err) {
        console.error('[Connectivity] Error during synchronization:', err);
      } finally {
        isSyncingRef.current = false;
        setIsSyncing(false);
        setSyncProgress(null);
      }
    },
    [checkBackendHealth, refreshPendingCount]
  );

  // Setup browser online/offline events & periodic heartbeat
  useEffect(() => {
    const handleOnline = async () => {
      console.log('[Connectivity] Browser online event fired.');
      setIsBrowserOnline(true);
      const reachable = await checkBackendHealth();
      if (reachable) {
        triggerSync();
      }
    };

    const handleOffline = () => {
      console.log('[Connectivity] Browser offline event fired.');
      setIsBrowserOnline(false);
      setIsBackendReachable(false);
    };

    const handleVisibilityChange = () => {
      // Foreground retry mechanism when application becomes active/visible
      if (document.visibilityState === 'visible') {
        console.log('[Connectivity] App foregrounded - verifying reachability.');
        checkBackendHealth().then((reachable) => {
          if (reachable) triggerSync();
        });
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleVisibilityChange);

    // Initial check
    refreshPendingCount();
    checkBackendHealth();

    // Periodic Heartbeat every 15 seconds
    const interval = setInterval(async () => {
      if (navigator.onLine) {
        const reachable = await checkBackendHealth();
        if (reachable) {
          const count = await refreshPendingCount();
          if (count > 0 && !isSyncingRef.current) {
            triggerSync();
          }
        }
      } else {
        setIsBrowserOnline(false);
        setIsBackendReachable(false);
      }
    }, 15000);

    // Register Service Worker and listen for background sync message
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          console.log('[SW] Service Worker registered with scope:', reg.scope);
        })
        .catch((err) => {
          console.warn('[SW] Registration failed:', err);
        });

      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'TRIGGER_BACKGROUND_SYNC') {
          console.log('[Connectivity] Triggered by Service Worker background sync');
          triggerSync();
        }
      });
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleVisibilityChange);
      clearInterval(interval);
    };
  }, [checkBackendHealth, refreshPendingCount, triggerSync]);

  // Overall effective online status
  const isFullyConnected = isBrowserOnline && isBackendReachable;

  return (
    <ConnectivityContext.Provider
      value={{
        isBrowserOnline,
        isBackendReachable,
        isFullyConnected,
        isSyncing,
        pendingCount,
        syncProgress,
        lastSyncResult,
        lastHeartbeatTime,
        triggerSync,
        refreshPendingCount,
        checkBackendHealth,
      }}
    >
      {children}
    </ConnectivityContext.Provider>
  );
}

export function useConnectivity() {
  const context = useContext(ConnectivityContext);
  if (!context) {
    throw new Error('useConnectivity must be used within a ConnectivityProvider');
  }
  return context;
}
