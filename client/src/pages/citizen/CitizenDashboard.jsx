import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConnectivity } from '../../context/ConnectivityContext';
import { db, getDrafts } from '../../database/db';
import { api } from '../../services/api';
import ReportStatusBadge from '../../components/common/ReportStatusBadge';
import {
  Droplet,
  PlusCircle,
  Clock,
  CheckCircle,
  Search,
  AlertTriangle,
  ArrowRight,
  RefreshCw,
  FileEdit,
  MapPin,
  Calendar,
  Layers,
} from 'lucide-react';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const {
    isFullyConnected,
    isSyncing,
    pendingCount,
    triggerSync,
    refreshPendingCount,
  } = useConnectivity();

  const [serverReports, setServerReports] = useState([]);
  const [drafts, setDrafts] = useState([]);
  const [pendingQueue, setPendingQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load all data (both local IndexedDB and server reports)
  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // 1. Load local drafts & pending sync items from IndexedDB
      const [localDrafts, queueItems] = await Promise.all([
        getDrafts(),
        db.syncQueue.toArray(),
      ]);
      setDrafts(localDrafts || []);
      setPendingQueue(queueItems || []);

      // 2. If online and authenticated, fetch user's reports from server
      if (isFullyConnected && user) {
        try {
          const res = await api.getReports();
          if (res && res.reports) {
            setServerReports(res.reports);
          }
        } catch (e) {
          console.warn('Could not fetch server reports:', e);
        }
      } else {
        // Fallback to locally cached reports in IndexedDB (for offline or guest mode)
        const cached = await db.cachedReports.toArray();
        setServerReports(cached || []);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [isFullyConnected, user, isSyncing]);

  // Combine reports for stats calculation
  const totalSubmitted = serverReports.length;
  const underReviewCount = serverReports.filter((r) =>
    ['UNDER_REVIEW', 'VERIFIED', 'ASSIGNED', 'IN_PROGRESS'].includes(r.status)
  ).length;
  const resolvedCount = serverReports.filter((r) => r.status === 'RESOLVED').length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-aqua-700 via-aqua-600 to-teal-600 text-white p-6 sm:p-8 shadow-xl shadow-aqua-700/15">
        <div className="relative z-10 max-w-2xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-white/20 backdrop-blur text-white mb-3">
            <Droplet className="w-3.5 h-3.5" />
            <span>Community Water Sentinel</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back{user ? `, ${user.name}` : ''}!
          </h1>
          <p className="mt-2 text-sm sm:text-base text-aqua-100">
            Report visible leaks, track repair crews in real-time, and preserve municipal water
            resources — even when you are offline in the field.
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/report/new"
              className="inline-flex items-center gap-2 bg-white text-aqua-800 hover:bg-aqua-50 font-bold px-5 py-2.5 rounded-xl shadow-md transition active:scale-95 text-sm"
            >
              <PlusCircle className="w-4 h-4 text-aqua-600" />
              <span>Report Water Leak</span>
            </Link>
            <Link
              to="/map"
              className="inline-flex items-center gap-2 bg-aqua-800/40 hover:bg-aqua-800/60 border border-white/20 text-white font-semibold px-4 py-2.5 rounded-xl transition text-sm"
            >
              <MapPin className="w-4 h-4" />
              <span>View Community Map</span>
            </Link>
          </div>
        </div>

        {/* Decorative Background Blob */}
        <div className="absolute right-0 bottom-0 translate-x-12 translate-y-12 w-80 h-80 rounded-full bg-white/10 blur-2xl pointer-events-none" />
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Submitted */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Total Reports
            </p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{totalSubmitted}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Pending Sync */}
        <div
          className={`rounded-2xl p-5 border shadow-sm flex items-center justify-between transition-colors ${
            pendingCount > 0
              ? 'bg-amber-50/70 border-amber-200 text-amber-900'
              : 'bg-white border-slate-200/80'
          }`}
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Pending Sync
            </p>
            <h3
              className={`text-2xl font-bold mt-1 ${
                pendingCount > 0 ? 'text-amber-700' : 'text-slate-900'
              }`}
            >
              {pendingCount}
            </h3>
          </div>
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              pendingCount > 0 ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'
            }`}
          >
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Under Review */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              In Remediation
            </p>
            <h3 className="text-2xl font-bold text-slate-900 mt-1">{underReviewCount}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Search className="w-6 h-6" />
          </div>
        </div>

        {/* Resolved */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              Leaks Resolved
            </p>
            <h3 className="text-2xl font-bold text-emerald-600 mt-1">{resolvedCount}</h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Sync Queue Manager Section (Module 2) */}
      {pendingQueue.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-amber-200 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-amber-100">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Offline Reports Awaiting Synchronization ({pendingQueue.length})
              </h2>
            </div>
            {isFullyConnected && (
              <button
                onClick={() => triggerSync(true)}
                disabled={isSyncing}
                className="inline-flex items-center gap-1.5 bg-aqua-600 hover:bg-aqua-700 text-white text-xs font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100 mt-2">
            {pendingQueue.map((item) => (
              <div key={item.clientReportId} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-800">
                      {item.payload.category}
                    </span>
                    <ReportStatusBadge status="PENDING_SYNC" size="sm" />
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                    {item.payload.description}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1 font-mono">
                    ID: {item.clientReportId} • Retries: {item.retryCount || 0}
                  </p>
                </div>
                {item.lastError && (
                  <span className="text-[11px] text-rose-500 max-w-xs text-right line-clamp-1">
                    {item.lastError}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Local Drafts Section (Module 1) */}
      {drafts.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <FileEdit className="w-5 h-5 text-slate-600" />
              <h2 className="text-sm font-bold text-slate-900">
                Saved Local Drafts ({drafts.length})
              </h2>
            </div>
            <span className="text-xs text-slate-600">Saved in browser IndexedDB</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
            {drafts.map((draft) => (
              <div
                key={draft.clientReportId}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:border-aqua-300 transition flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-900">
                      {draft.category || 'Untitled Draft'}
                    </span>
                    <ReportStatusBadge status="DRAFT" size="sm" />
                  </div>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-1">
                    {draft.description || 'No description entered yet.'}
                  </p>
                  <span className="text-[10px] text-slate-600 mt-1 block">
                    Saved: {new Date(draft.savedAt).toLocaleTimeString()}
                  </span>
                </div>
                <Link
                  to={`/report/new?draftId=${draft.clientReportId}`}
                  className="text-xs font-semibold text-aqua-600 hover:text-aqua-700 bg-white border border-aqua-200 px-3 py-1.5 rounded-lg shadow-sm"
                >
                  Resume
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Report History */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Leakage Reports</h2>
            <p className="text-xs text-slate-500">Live progress of your reported leaks</p>
          </div>
          <button
            onClick={loadDashboardData}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition"
            title="Refresh list"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {loading ? (
          <div className="py-12 flex justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aqua-600" />
          </div>
        ) : serverReports.length === 0 ? (
          <div className="py-12 text-center text-slate-600">
            <Droplet className="w-12 h-12 mx-auto text-slate-300 mb-2" />
            <p className="font-semibold text-sm">No reports submitted yet</p>
            <p className="text-xs mt-1">Tap below to submit your first water leak observation.</p>
            <Link
              to="/report/new"
              className="inline-flex items-center gap-2 mt-4 bg-aqua-600 text-white text-xs font-semibold px-4 py-2 rounded-xl hover:bg-aqua-700 transition"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Report Water Leak</span>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {serverReports.map((report) => (
              <Link
                key={report.id || report.clientReportId}
                to={`/report/${report.id || report.clientReportId}`}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 px-2 rounded-xl transition group"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900 group-hover:text-aqua-600 transition">
                      {report.category}
                    </span>
                    <ReportStatusBadge status={report.status} size="sm" />
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2 max-w-xl">
                    {report.description}
                  </p>
                  <div className="flex items-center gap-4 text-[11px] text-slate-600 pt-0.5">
                    {report.manualLocation && (
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-slate-600" />
                        <span>{report.manualLocation}</span>
                      </span>
                    )}
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-slate-600" />
                      <span>{new Date(report.observedAt || report.createdAt).toLocaleDateString()}</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-600">
                      ID: {report.clientReportId?.slice(0, 12)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-aqua-600 group-hover:translate-x-1 transition" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
