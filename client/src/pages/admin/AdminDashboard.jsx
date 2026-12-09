import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../services/api';
import ReportStatusBadge from '../../components/common/ReportStatusBadge';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle,
  Clock,
  Search,
  Filter,
  Wrench,
  UserCheck,
  XCircle,
  Eye,
  RefreshCw,
  ExternalLink,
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

export default function AdminDashboard() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const defaultCenter = [12.9716, 77.5946];

  const fetchReports = async () => {
    setLoading(true);
    try {
      const res = await api.getReports();
      if (res && res.reports) {
        setReports(res.reports);
      }
    } catch (err) {
      console.error('Error fetching admin reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();

    // Auto-refresh when window regains focus or every 10s so new user reports appear promptly
    const handleFocus = () => fetchReports();
    window.addEventListener('focus', handleFocus);
    const interval = setInterval(fetchReports, 10000);

    return () => {
      window.removeEventListener('focus', handleFocus);
      clearInterval(interval);
    };
  }, []);

  // Filtered reports
  const filtered = reports.filter((r) => {
    const matchesSearch =
      searchTerm === '' ||
      r.clientReportId.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (r.manualLocation && r.manualLocation.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesStatus = statusFilter === 'ALL' || r.status === statusFilter;
    const matchesCategory = categoryFilter === 'ALL' || r.category === categoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Calculate KPIs
  const total = reports.length;
  const newReports = reports.filter((r) => r.status === 'SUBMITTED').length;
  const underReview = reports.filter((r) => r.status === 'UNDER_REVIEW').length;
  const assigned = reports.filter((r) => r.status === 'ASSIGNED').length;
  const inProgress = reports.filter((r) => r.status === 'IN_PROGRESS').length;
  const resolved = reports.filter((r) => r.status === 'RESOLVED').length;
  const rejected = reports.filter((r) => r.status === 'REJECTED').length;

  // Suspected duplicates pending review
  const pendingDuplicates = reports.filter(
    (r) => r.primaryFlags && r.primaryFlags.length > 0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-aqua-600 text-white">
              <ShieldAlert className="w-5 h-5" />
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              Maintenance & Operations Command Center
            </h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Verify citizen reports, assign repair teams, detect duplicates, and monitor citywide water assets.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/analytics"
            className="text-xs font-semibold px-4 py-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 rounded-xl shadow-sm transition"
          >
            Analytics & Telemetry
          </Link>
          <button
            onClick={fetchReports}
            className="p-2 bg-white hover:bg-slate-50 border border-slate-300 text-slate-600 rounded-xl shadow-sm transition"
            title="Refresh Data"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Suspected Duplicate Alert Banner (Module 7) */}
      {pendingDuplicates.length > 0 && (
        <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 shadow-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-amber-950">
                  Intelligent Duplicate Assistance: {pendingDuplicates.length} Suspected Duplicate(s)
                </h3>
                <p className="text-xs text-amber-800 mt-0.5 max-w-2xl">
                  Our geospatial & text similarity engine identified newly submitted leaks within close proximity of active existing reports. Human administrator review required.
                </p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-amber-900 bg-amber-200/80 px-2.5 py-1 rounded-full">
              Action Recommended
            </span>
          </div>

          <div className="mt-3 divide-y divide-amber-200/60 border-t border-amber-200/80 pt-2">
            {pendingDuplicates.slice(0, 3).map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-900">{r.category}</span>
                  <span className="font-mono text-slate-500">#{r.clientReportId.slice(0, 8)}</span>
                  <span className="text-slate-600 truncate max-w-md">— {r.description}</span>
                </div>
                <Link
                  to={`/admin/report/${r.id}`}
                  className="font-bold text-aqua-700 hover:text-aqua-800 underline flex items-center gap-1"
                >
                  <span>Review Duplicate</span>
                  <ExternalLink className="w-3 h-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-slate-500">Total Leaks</p>
          <p className="text-xl font-bold text-slate-900 mt-1">{total}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-blue-200 bg-blue-50/20 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-blue-600">New / Submitted</p>
          <p className="text-xl font-bold text-blue-700 mt-1">{newReports}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-indigo-200 bg-indigo-50/20 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-indigo-600">Under Review</p>
          <p className="text-xl font-bold text-indigo-700 mt-1">{underReview}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-purple-200 bg-purple-50/20 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-purple-600">Assigned</p>
          <p className="text-xl font-bold text-purple-700 mt-1">{assigned}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-orange-200 bg-orange-50/20 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-orange-600">In Progress</p>
          <p className="text-xl font-bold text-orange-700 mt-1">{inProgress}</p>
        </div>
        <div className="bg-white p-4 rounded-xl border border-emerald-200 bg-emerald-50/20 shadow-sm">
          <p className="text-[11px] font-semibold uppercase text-emerald-600">Resolved</p>
          <p className="text-xl font-bold text-emerald-700 mt-1">{resolved}</p>
        </div>
      </div>

      {/* Interactive Map & Management Table Layout */}
      <div className="space-y-6">
        {/* Admin Interactive Map */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900">
              City Incident Geolocation Map
            </h2>
            <span className="text-xs text-slate-500">
              Pins reflect all municipal reports with coordinates
            </span>
          </div>

          <div className="h-80 w-full rounded-xl overflow-hidden border border-slate-200 shadow-inner">
            <MapContainer
              center={defaultCenter}
              zoom={13}
              scrollWheelZoom={false}
              className="h-full w-full"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              {reports.map((r) => {
                if (!r.latitude || !r.longitude) return null;
                return (
                  <Marker key={r.id} position={[r.latitude, r.longitude]} icon={customMarkerIcon}>
                    <Popup>
                      <div className="p-1 space-y-1 text-xs">
                        <strong>{r.category}</strong>
                        <p className="text-slate-600">{r.manualLocation || r.description}</p>
                        <ReportStatusBadge status={r.status} size="sm" />
                        <div className="pt-2">
                          <Link
                            to={`/admin/report/${r.id}`}
                            className="text-aqua-600 font-bold underline"
                          >
                            Open Details & Workflow
                          </Link>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex flex-col md:flex-row gap-3 items-center justify-between">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search by ID, keyword, landmark..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="VERIFIED">Verified</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
              >
                <option value="ALL">All Categories</option>
                <option value="Pipe Leakage">Pipe Leakage</option>
                <option value="Overflowing Tap">Overflowing Tap</option>
                <option value="Damaged Public Water Line">Damaged Public Water Line</option>
                <option value="Water Tank Overflow">Water Tank Overflow</option>
                <option value="Unknown Source">Unknown Source</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Reports Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-600">
              <thead className="bg-slate-50 text-slate-700 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Report ID</th>
                  <th className="py-3 px-4">Category & Details</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Location</th>
                  <th className="py-3 px-4">Reporter</th>
                  <th className="py-3 px-4">Assigned To</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rep) => (
                  <tr key={rep.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4 font-mono font-medium text-slate-900">
                      {rep.clientReportId.slice(0, 10)}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                        <span>{rep.category}</span>
                        {rep.imageUrl && (
                          <span className="text-[10px] font-medium bg-sky-50 text-sky-700 border border-sky-200 px-1.5 py-0.5 rounded">
                            Photo
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {rep.description}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <ReportStatusBadge status={rep.status} size="sm" />
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate">
                      {rep.manualLocation || (rep.latitude ? `${rep.latitude.toFixed(4)}, ${rep.longitude.toFixed(4)}` : 'No location')}
                    </td>
                    <td className="py-3 px-4">
                      {rep.user ? rep.user.name : <span className="text-slate-400 italic">Guest</span>}
                    </td>
                    <td className="py-3 px-4">
                      {rep.assignedTo ? (
                        <span className="font-medium text-slate-800">{rep.assignedTo.name}</span>
                      ) : (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <Link
                        to={`/admin/report/${rep.id}`}
                        className="inline-flex items-center gap-1 bg-aqua-50 hover:bg-aqua-100 text-aqua-700 font-bold px-2.5 py-1 rounded-lg border border-aqua-200 transition"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Manage</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
