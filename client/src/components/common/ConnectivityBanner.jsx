import React from 'react';
import { useConnectivity } from '../../context/ConnectivityContext';
import { Wifi, WifiOff, RefreshCw, AlertCircle, CheckCircle } from 'lucide-react';

export default function ConnectivityBanner() {
  const {
    isFullyConnected,
    isBrowserOnline,
    isBackendReachable,
    isSyncing,
    pendingCount,
    syncProgress,
    lastSyncResult,
    triggerSync,
  } = useConnectivity();

  // If fully connected and nothing pending and no recent sync result, don't show intrusive banner
  if (isFullyConnected && pendingCount === 0 && !isSyncing && !lastSyncResult) {
    return null;
  }

  return (
    <div className="w-full bg-slate-900 text-white text-xs sm:text-sm px-4 py-2.5 transition-all shadow-md">
      <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
        {/* Left: Status Message */}
        <div className="flex items-center gap-2.5">
          {!isBrowserOnline ? (
            <span className="flex items-center gap-1.5 text-rose-300 font-medium">
              <WifiOff className="w-4 h-4 text-rose-400" />
              <span>Offline Mode: Internet connection lost.</span>
            </span>
          ) : !isBackendReachable ? (
            <span className="flex items-center gap-1.5 text-amber-300 font-medium">
              <AlertCircle className="w-4 h-4 text-amber-400" />
              <span>Backend Unreachable: Server is temporarily unavailable.</span>
            </span>
          ) : isSyncing ? (
            <span className="flex items-center gap-1.5 text-sky-300 font-medium">
              <RefreshCw className="w-4 h-4 text-sky-400 animate-spin" />
              <span>
                Synchronizing reports with server...{' '}
                {syncProgress ? `(${syncProgress.processed}/${syncProgress.total})` : ''}
              </span>
            </span>
          ) : lastSyncResult && lastSyncResult.successful > 0 ? (
            <span className="flex items-center gap-1.5 text-emerald-300 font-medium">
              <CheckCircle className="w-4 h-4 text-emerald-400" />
              <span>
                Successfully synchronized {lastSyncResult.successful} report(s) to server.
              </span>
            </span>
          ) : (
            <span className="flex items-center gap-1.5 text-slate-300 font-medium">
              <Wifi className="w-4 h-4 text-emerald-400" />
              <span>Connected & Ready</span>
            </span>
          )}

          {/* Explanation that data is safe in IndexedDB */}
          {(!isFullyConnected || pendingCount > 0) && (
            <span className="hidden md:inline text-slate-300">
              — Data is safely preserved locally in IndexedDB.
            </span>
          )}
        </div>

        {/* Right: Pending Count & Manual Sync Button */}
        <div className="flex items-center gap-3">
          {pendingCount > 0 && (
            <span className="bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2.5 py-0.5 rounded-full text-xs font-semibold">
              {pendingCount} pending sync
            </span>
          )}

          {isFullyConnected && pendingCount > 0 && (
            <button
              onClick={() => triggerSync(true)}
              disabled={isSyncing}
              className="inline-flex items-center gap-1.5 bg-aqua-600 hover:bg-aqua-500 active:scale-95 text-white px-3 py-1 rounded-md text-xs font-medium transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
