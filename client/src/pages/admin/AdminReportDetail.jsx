import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { api } from '../../services/api';
import ReportStatusBadge from '../../components/common/ReportStatusBadge';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  UserCheck,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Send,
  Wrench,
  Search,
  CheckCheck,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';

const customMarkerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export default function AdminReportDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [report, setReport] = useState(null);
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  // Status Modal / Action state
  const [selectedWorkerId, setSelectedWorkerId] = useState('');
  const [adminRemarks, setAdminRemarks] = useState('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [reportRes, workersRes] = await Promise.all([
        api.getReportById(id),
        api.getWorkers().catch(() => ({ workers: [] })),
      ]);

      if (reportRes && reportRes.report) {
        setReport(reportRes.report);
      }
      if (workersRes && workersRes.workers) {
        setWorkers(workersRes.workers);
      }
    } catch (err) {
      setError(err.message || 'Error fetching report details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportData();
  }, [id]);

  // Handle Workflow Status Transition
  const handleStatusChange = async (newStatus, customRemarks = null) => {
    try {
      setActionLoading(true);
      setError(null);

      const res = await api.updateStatus(
        report.id,
        newStatus,
        customRemarks || adminRemarks || `Status changed to ${newStatus} by administrator.`
      );

      if (res && res.success) {
        setSuccessMsg(`Status successfully transitioned to ${newStatus}.`);
        setAdminRemarks('');
        await fetchReportData();
      }
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Rejection
  const handleRejectConfirm = async () => {
    if (!rejectionReason.trim()) {
      setError('A rejection reason is mandatory.');
      return;
    }
    await handleStatusChange('REJECTED', rejectionReason);
    setRejectModalOpen(false);
    setRejectionReason('');
  };

  // Handle Worker Assignment
  const handleAssignWorker = async () => {
    if (!selectedWorkerId) return;
    try {
      setActionLoading(true);
      setError(null);

      const res = await api.assignReport(report.id, selectedWorkerId, adminRemarks);
      if (res && res.success) {
        setSuccessMsg('Report assigned to technician.');
        setSelectedWorkerId('');
        setAdminRemarks('');
        await fetchReportData();
      }
    } catch (err) {
      setError(err.message || 'Failed to assign worker.');
    } finally {
      setActionLoading(false);
    }
  };

  // Handle Duplicate Flag Resolution (Module 7: Human Decision Making)
  const handleResolveDuplicate = async (flagId, decision) => {
    try {
      setActionLoading(true);
      const res = await api.resolveDuplicateFlag(flagId, decision, adminRemarks);
      if (res && res.success) {
        setSuccessMsg(`Duplicate review recorded as: ${decision}.`);
        await fetchReportData();
      }
    } catch (err) {
      setError(err.message || 'Failed to resolve duplicate flag.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aqua-600"></div>
      </div>
    );
  }

  if (error && !report) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">Report Error</h2>
        <p className="text-sm text-slate-500 mt-1">{error}</p>
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 mt-4 text-xs font-semibold text-aqua-600 hover:text-aqua-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Admin Dashboard</span>
        </Link>
      </div>
    );
  }

  const allFlags = [...(report.primaryFlags || []), ...(report.duplicateFlags || [])];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Operations Dashboard</span>
        </Link>
        <span className="text-xs font-mono text-slate-400">ID: {report.clientReportId}</span>
      </div>

      {successMsg && (
        <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-900 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>{successMsg}</span>
          </div>
          <button onClick={() => setSuccessMsg(null)} className="text-emerald-700 font-bold">
            ×
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>{error}</span>
          </div>
          <button onClick={() => setError(null)} className="text-rose-700 font-bold">
            ×
          </button>
        </div>
      )}

      {/* Suspected Duplicate Review Box (Module 7) */}
      {allFlags.length > 0 && (
        <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-amber-950">
                Suspected Duplicate Leak Report Detected
              </h3>
              <p className="text-xs text-amber-800">
                The intelligent duplicate detection engine flagged this submission against existing records based on proximity, category, and text similarity.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {allFlags.map((flag) => {
              const other = flag.possibleDuplicateReport || flag.report;
              return (
                <div
                  key={flag.id}
                  className="bg-white p-4 rounded-xl border border-amber-200 text-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-800">
                        Matching Report #{other?.clientReportId?.slice(0, 8)}
                      </span>
                      <ReportStatusBadge status={other?.status} size="sm" />
                    </div>
                    <div className="flex items-center gap-4 text-slate-600 font-mono text-[11px]">
                      <span>Geographic Distance: ~{Math.round(flag.distanceMeters)}m</span>
                      <span>•</span>
                      <span>Similarity Score: {Math.round(flag.similarityScore * 100)}%</span>
                      <span>•</span>
                      <span className="font-bold text-amber-700">Status: {flag.reviewStatus}</span>
                    </div>
                  </div>

                  {/* Side-by-side comparison */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-3 bg-slate-50 rounded-lg">
                      <span className="font-bold text-[10px] uppercase text-slate-400 block mb-1">
                        Current Report
                      </span>
                      <p className="font-semibold text-slate-800">{report.category}</p>
                      <p className="text-slate-600 mt-1">{report.description}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{report.manualLocation}</p>
                    </div>

                    <div className="p-3 bg-amber-50/50 rounded-lg border border-amber-100">
                      <span className="font-bold text-[10px] uppercase text-amber-600 block mb-1">
                        Suspected Match
                      </span>
                      <p className="font-semibold text-slate-800">{other?.category}</p>
                      <p className="text-slate-600 mt-1">{other?.description}</p>
                      <p className="text-[11px] text-slate-400 mt-1">{other?.manualLocation}</p>
                    </div>
                  </div>

                  {flag.reviewStatus === 'PENDING' && (
                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleResolveDuplicate(flag.id, 'SEPARATE_ISSUE')}
                        disabled={actionLoading}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-xs transition"
                      >
                        Mark as Separate Issue
                      </button>
                      <button
                        onClick={() => handleResolveDuplicate(flag.id, 'CONFIRMED_DUPLICATE')}
                        disabled={actionLoading}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-lg text-xs transition"
                      >
                        Confirm Duplicate
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Grid: Details + Workflow Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Report Details & Map */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metadata Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-xl font-bold text-slate-900">{report.category}</h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reported by {report.user ? `${report.user.name} (${report.user.email})` : 'Guest Citizen'}
                </p>
              </div>
              <ReportStatusBadge status={report.status} size="lg" />
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase text-slate-400 mb-1">Description</h3>
              <p className="text-sm text-slate-800 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                {report.description}
              </p>
            </div>

            {report.imageUrl && (
              <div>
                <h3 className="text-xs font-bold uppercase text-slate-400 mb-2">Evidence Photo</h3>
                <div className="rounded-xl overflow-hidden border border-slate-200 max-h-80 bg-slate-900/5 flex justify-center">
                  <img src={report.imageUrl} alt="Water leak evidence" className="object-contain max-h-80 w-auto" />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4 text-xs border-t border-slate-100 pt-3">
              <div>
                <span className="text-slate-400 block font-medium">Observed Time</span>
                <span className="font-semibold text-slate-800">
                  {new Date(report.observedAt).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Reported Landmark</span>
                <span className="font-semibold text-slate-800">
                  {report.manualLocation || 'N/A'}
                </span>
              </div>
            </div>
          </div>

          {/* Incident Geolocation Map */}
          {report.latitude && report.longitude && (
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Geographic Coordinates: {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
              </h3>
              <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-200">
                <MapContainer
                  center={[report.latitude, report.longitude]}
                  zoom={15}
                  scrollWheelZoom={false}
                  className="h-full w-full"
                >
                  <TileLayer
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  />
                  <Marker position={[report.latitude, report.longitude]} icon={customMarkerIcon}>
                    <Popup>
                      <div className="text-xs">
                        <strong>{report.category}</strong>
                        <p>{report.manualLocation}</p>
                      </div>
                    </Popup>
                  </Marker>
                </MapContainer>
              </div>
            </div>
          )}

          {/* Complete Audit History Timeline */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Audit Trail & Lifecycle History
            </h3>
            <div className="space-y-4 border-l-2 border-slate-200 ml-2 pl-4">
              {report.history?.map((h, i) => (
                <div key={h.id || i} className="relative">
                  <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-aqua-600 ring-4 ring-white" />
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-slate-800">
                      {h.previousStatus} → {h.newStatus}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(h.timestamp).toLocaleString()}
                    </span>
                  </div>
                  {h.remarks && (
                    <p className="text-xs text-slate-600 mt-1 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                      {h.remarks}
                    </p>
                  )}
                  {h.updatedBy && (
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      By {h.updatedBy.name} ({h.updatedBy.role})
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Col: Maintenance Workflow Controls */}
        <div className="space-y-6">
          {/* Workflow Stepper Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-5">
            <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
              Maintenance Workflow Actions
            </h2>

            {/* Remarks Input */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Administrative Remarks
              </label>
              <textarea
                rows={2}
                value={adminRemarks}
                onChange={(e) => setAdminRemarks(e.target.value)}
                placeholder="Add inspection notes, excavation updates, clamp specs..."
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
              />
            </div>

            {/* Workflow Action Buttons */}
            <div className="space-y-2">
              <span className="text-[11px] font-bold uppercase text-slate-400 block mb-1">
                Advance Report Status:
              </span>

              {report.status === 'SUBMITTED' && (
                <button
                  onClick={() => handleStatusChange('UNDER_REVIEW')}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-sm"
                >
                  <Search className="w-4 h-4" />
                  <span>Mark as Under Review</span>
                </button>
              )}

              {['SUBMITTED', 'UNDER_REVIEW'].includes(report.status) && (
                <button
                  onClick={() => handleStatusChange('VERIFIED')}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 bg-sky-600 hover:bg-sky-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-sm"
                >
                  <CheckCircle className="w-4 h-4" />
                  <span>Verify Report</span>
                </button>
              )}

              {['VERIFIED', 'ASSIGNED'].includes(report.status) && (
                <button
                  onClick={() => handleStatusChange('IN_PROGRESS')}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-sm"
                >
                  <Wrench className="w-4 h-4" />
                  <span>Mark Work In Progress</span>
                </button>
              )}

              {report.status === 'IN_PROGRESS' && (
                <button
                  onClick={() => handleStatusChange('RESOLVED')}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition shadow-md shadow-emerald-600/20"
                >
                  <CheckCheck className="w-4 h-4" />
                  <span>Mark as Resolved</span>
                </button>
              )}

              {report.status !== 'REJECTED' && report.status !== 'RESOLVED' && (
                <button
                  onClick={() => setRejectModalOpen(true)}
                  disabled={actionLoading}
                  className="w-full flex items-center justify-center gap-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold py-2 px-4 rounded-xl text-xs transition"
                >
                  <XCircle className="w-4 h-4" />
                  <span>Reject Report</span>
                </button>
              )}
            </div>

            {/* Assignment Section */}
            <div className="border-t border-slate-100 pt-4 space-y-3">
              <span className="text-[11px] font-bold uppercase text-slate-400 block">
                Assign Maintenance Personnel
              </span>
              <select
                value={selectedWorkerId}
                onChange={(e) => setSelectedWorkerId(e.target.value)}
                className="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
              >
                <option value="">Select Technician...</option>
                {workers.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.role})
                  </option>
                ))}
              </select>

              <button
                onClick={handleAssignWorker}
                disabled={actionLoading || !selectedWorkerId}
                className="w-full flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-2 px-4 rounded-xl text-xs transition disabled:opacity-50"
              >
                <UserCheck className="w-4 h-4" />
                <span>Assign Technician</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Reject Modal */}
      {rejectModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
            <h3 className="text-base font-bold text-slate-900">
              Reject Leakage Report
            </h3>
            <p className="text-xs text-slate-500">
              Please provide a specific administrative explanation (e.g., private plumbing issue, unfounded report, non-municipal asset).
            </p>
            <textarea
              rows={3}
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="Mandatory rejection reason..."
              className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setRejectModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectConfirm}
                disabled={!rejectionReason.trim()}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg disabled:opacity-50"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
