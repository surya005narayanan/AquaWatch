import React, { useState, useEffect } from 'react';
import { api } from '../../services/api';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Layers,
  ShieldCheck,
  Server,
  Zap,
} from 'lucide-react';

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await api.getAnalytics();
      if (res && res.analytics) {
        setData(res.analytics);
      }
    } catch (err) {
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aqua-600"></div>
      </div>
    );
  }

  const {
    totalReports,
    statusCounts,
    categoryCounts,
    avgResolutionHours,
    resolvedWithTimeCount,
    duplicateFlags,
    syncTelemetry,
    recentSyncLogs,
  } = data;

  const maxCategoryCount = Math.max(...Object.values(categoryCounts), 1);
  const maxStatusCount = Math.max(...Object.values(statusCounts), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-teal-600 text-white">
              <BarChart3 className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Operational Analytics & Telemetry
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Real empirical metrics derived directly from system events, IndexedDB synchronizations, and lifecycle audits.
          </p>
        </div>
        <button
          onClick={fetchAnalytics}
          className="p-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 rounded-xl shadow-sm transition self-start sm:self-auto"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Top 4 KPI Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Reports */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Reports Logged
            </p>
            <h3 className="text-2xl font-black text-slate-900 mt-1">{totalReports}</h3>
            <span className="text-[11px] text-slate-400">Through PWA & REST API</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Layers className="w-6 h-6" />
          </div>
        </div>

        {/* Avg Resolution Turnaround */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Avg Time to Resolution
            </p>
            <h3 className="text-2xl font-black text-teal-600 mt-1">
              {avgResolutionHours > 0 ? `${avgResolutionHours} hrs` : 'N/A'}
            </h3>
            <span className="text-[11px] text-slate-400">
              Based on {resolvedWithTimeCount} resolved leaks
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        {/* Duplicate Flags Identified */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Suspected Duplicates
            </p>
            <h3 className="text-2xl font-black text-amber-600 mt-1">{duplicateFlags.total}</h3>
            <span className="text-[11px] text-amber-700">
              {duplicateFlags.pending} pending human review
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>

        {/* Successful Synchronizations */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              PWA Sync Operations
            </p>
            <h3 className="text-2xl font-black text-emerald-600 mt-1">
              {syncTelemetry.SUCCESS + syncTelemetry.IDEMPOTENT_IGNORED}
            </h3>
            <span className="text-[11px] text-slate-400">
              {syncTelemetry.IDEMPOTENT_IGNORED} duplicate sync attempts safely ignored
            </span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Zap className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Breakdown Charts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Category Distribution Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span>Reports by Leakage Category</span>
          </h2>
          <div className="space-y-3 pt-2">
            {Object.entries(categoryCounts).map(([cat, count]) => {
              const percentage = Math.round((count / totalReports) * 100) || 0;
              const barWidth = Math.round((count / maxCategoryCount) * 100);

              return (
                <div key={cat} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span>{cat}</span>
                    <span className="text-slate-500">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-aqua-500 to-teal-500 rounded-full transition-all duration-500"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Status Breakdown Chart */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900">Reports by Workflow Status</h2>
          <div className="space-y-3 pt-2">
            {Object.entries(statusCounts).map(([st, count]) => {
              const percentage = Math.round((count / totalReports) * 100) || 0;
              const barWidth = Math.round((count / maxStatusCount) * 100);

              return (
                <div key={st} className="space-y-1">
                  <div className="flex justify-between text-xs font-semibold text-slate-700">
                    <span className="capitalize">{st.toLowerCase().replace('_', ' ')}</span>
                    <span className="text-slate-500">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-slate-700 rounded-full transition-all duration-500"
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Synchronization Telemetry Table */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              PWA Synchronization Telemetry Logs
            </h2>
            <p className="text-xs text-slate-500">
              Real-time audit log tracking client sync events, duplicate protection, and error retries
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400">
            Total Telemetry Records: {recentSyncLogs.length}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Client Report ID</th>
                <th className="py-2.5 px-4">Sync Status</th>
                <th className="py-2.5 px-4">Diagnostic Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentSyncLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-50/80">
                  <td className="py-2.5 px-4 font-mono text-slate-500">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-medium text-slate-900">
                    {log.clientReportId}
                  </td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        log.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : log.status === 'IDEMPOTENT_IGNORED'
                          ? 'bg-blue-100 text-blue-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600">{log.message}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
