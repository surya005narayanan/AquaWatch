import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../../services/api';
import { db } from '../../database/db';
import ReportStatusBadge from '../../components/common/ReportStatusBadge';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  User,
  Shield,
  FileText,
  CheckCircle,
  AlertTriangle,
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

const STEPS = [
  'SUBMITTED',
  'UNDER_REVIEW',
  'VERIFIED',
  'ASSIGNED',
  'IN_PROGRESS',
  'RESOLVED',
];

export default function ReportDetails() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchReport() {
      setLoading(true);
      try {
        // Try server first
        try {
          const res = await api.getReportById(id);
          if (res && res.report) {
            setReport(res.report);
            return;
          }
        } catch (serverErr) {
          console.warn('Server fetch failed, falling back to local storage:', serverErr);
        }

        // Fallback to IndexedDB (offline resilience)
        const local = await db.cachedReports
          .where('clientReportId')
          .equals(id)
          .or('id')
          .equals(id)
          .first();

        if (local) {
          setReport(local);
        } else {
          // Check drafts
          const draft = await db.drafts
            .where('clientReportId')
            .equals(id)
            .first();
          if (draft) {
            setReport(draft);
          } else {
            setError('Report not found.');
          }
        }
      } catch (err) {
        setError(err.message || 'Error loading report.');
      } finally {
        setLoading(false);
      }
    }
    fetchReport();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aqua-600"></div>
      </div>
    );
  }

  if (error || !report) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-12 text-center">
        <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h2 className="text-lg font-bold text-slate-800">Report Not Available</h2>
        <p className="text-sm text-slate-500 mt-1">{error || 'Unable to locate report.'}</p>
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 mt-4 text-xs font-semibold text-aqua-600 hover:text-aqua-700"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    );
  }

  const currentStepIdx = STEPS.indexOf(report.status);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Back button */}
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>Back to Reports</span>
      </Link>

      {/* Header Info */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{report.category}</h1>
            <ReportStatusBadge status={report.status} size="md" />
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-2 font-mono">
            <span>ID: {report.clientReportId}</span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>
                Observed: {new Date(report.observedAt || report.createdAt).toLocaleString()}
              </span>
            </span>
          </div>
        </div>

        {report.assignedTo && (
          <div className="text-right sm:border-l sm:border-slate-100 sm:pl-4">
            <span className="text-[10px] uppercase font-bold text-slate-400">Assigned Technician</span>
            <div className="text-xs font-bold text-slate-800">{report.assignedTo.name}</div>
          </div>
        )}
      </div>

      {/* Lifecycle Progress Stepper */}
      {report.status !== 'REJECTED' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-4">
            Remediation Progress
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            {STEPS.map((step, idx) => {
              const isPastOrCurrent = currentStepIdx >= idx;
              const isCurrent = currentStepIdx === idx;

              return (
                <div
                  key={step}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    isCurrent
                      ? 'bg-aqua-50 border-aqua-500 text-aqua-900 font-bold ring-2 ring-aqua-500/20'
                      : isPastOrCurrent
                      ? 'bg-slate-50 border-slate-200 text-slate-700 font-medium'
                      : 'bg-white border-dashed border-slate-200 text-slate-300'
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wide">
                    Step {idx + 1}
                  </div>
                  <div className="text-xs capitalize mt-0.5">
                    {step.toLowerCase().replace('_', ' ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Details Grid: Description & Image */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Description & Location */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Description
            </h3>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {report.description}
            </p>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              Reported Location
            </h3>
            {report.manualLocation && (
              <p className="text-xs font-medium text-slate-800 flex items-center gap-1.5 mb-1">
                <MapPin className="w-3.5 h-3.5 text-aqua-600" />
                <span>{report.manualLocation}</span>
              </p>
            )}
            {report.latitude && report.longitude ? (
              <div className="text-[11px] font-mono text-slate-400">
                Coordinates: {report.latitude.toFixed(5)}, {report.longitude.toFixed(5)}
              </div>
            ) : (
              <div className="text-xs text-slate-400 italic">No GPS coordinates recorded</div>
            )}
          </div>
        </div>

        {/* Photo View */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Observation Photograph
          </h3>
          {report.imageUrl || report.photoData ? (
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900/5 max-h-72 flex justify-center">
              <img
                src={report.imageUrl || report.photoData}
                alt="Water leak"
                className="object-contain max-h-72 w-auto"
              />
            </div>
          ) : (
            <div className="h-48 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-400 text-xs">
              <FileText className="w-8 h-8 text-slate-300 mb-1" />
              <span>No photograph attached to this report</span>
            </div>
          )}
        </div>
      </div>

      {/* Map Pin View */}
      {report.latitude && report.longitude && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Incident Geolocation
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
                    <p>{report.manualLocation || 'Reported Location'}</p>
                  </div>
                </Popup>
              </Marker>
            </MapContainer>
          </div>
        </div>
      )}

      {/* Audit History Timeline */}
      {report.history && report.history.length > 0 && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Audit Trail & History
          </h3>
          <div className="space-y-3 border-l-2 border-slate-200 ml-2 pl-4">
            {report.history.map((h, i) => (
              <div key={h.id || i} className="relative">
                <span className="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-aqua-600 ring-4 ring-white" />
                <div className="flex items-center gap-2">
                  <ReportStatusBadge status={h.newStatus} size="sm" />
                  <span className="text-[11px] text-slate-400 font-mono">
                    {new Date(h.timestamp || h.createdAt).toLocaleString()}
                  </span>
                </div>
                {h.remarks && (
                  <p className="text-xs text-slate-600 mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    {h.remarks}
                  </p>
                )}
                {h.updatedBy && (
                  <span className="text-[10px] text-slate-400 mt-0.5 block">
                    Updated by {h.updatedBy.name} ({h.updatedBy.role})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
