import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { api } from '../../services/api';
import ReportStatusBadge from '../../components/common/ReportStatusBadge';
import { MapPin, Filter, Layers, RefreshCw, Droplet } from 'lucide-react';

// Create custom colored markers with SVG icons
const createStatusIcon = (color) => {
  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: `
      <div style="
        background-color: ${color};
        width: 28px;
        height: 28px;
        border-radius: 50% 50% 50% 0;
        transform: rotate(-45deg);
        display: flex;
        align-items: center;
        justify-content: center;
        border: 2px solid white;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.2);
      ">
        <div style="
          width: 8px;
          height: 8px;
          background-color: white;
          border-radius: 50%;
        "></div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -28],
  });
};

const ICONS = {
  SUBMITTED: createStatusIcon('#3b82f6'), // Blue
  UNDER_REVIEW: createStatusIcon('#6366f1'), // Indigo
  VERIFIED: createStatusIcon('#0ea5e9'), // Sky
  ASSIGNED: createStatusIcon('#a855f7'), // Purple
  IN_PROGRESS: createStatusIcon('#f97316'), // Orange
  RESOLVED: createStatusIcon('#10b981'), // Green
  DEFAULT: createStatusIcon('#64748b'), // Slate
};

export default function PublicMap() {
  const [reports, setReports] = useState([]);
  const [filteredReports, setFilteredReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');

  const defaultCenter = [12.9716, 77.5946];

  const fetchMapReports = async () => {
    setLoading(true);
    try {
      const res = await api.getPublicMap();
      if (res && res.reports) {
        setReports(res.reports);
        setFilteredReports(res.reports);
      }
    } catch (err) {
      console.error('Failed to load public map reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMapReports();
  }, []);

  // Filter handlers
  useEffect(() => {
    let result = [...reports];
    if (selectedCategory !== 'ALL') {
      result = result.filter((r) => r.category === selectedCategory);
    }
    if (selectedStatus !== 'ALL') {
      result = result.filter((r) => r.status === selectedStatus);
    }
    setFilteredReports(result);
  }, [selectedCategory, selectedStatus, reports]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-4">
      {/* Top Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Droplet className="w-5 h-5 text-aqua-600" />
            <h1 className="text-xl font-bold text-slate-900">Community Conservation Map</h1>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time public map of reported leaks and municipal repair status
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
          >
            <option value="ALL">All Categories</option>
            <option value="Pipe Leakage">Pipe Leakage</option>
            <option value="Overflowing Tap">Overflowing Tap</option>
            <option value="Damaged Public Water Line">Damaged Public Water Line</option>
            <option value="Water Tank Overflow">Water Tank Overflow</option>
            <option value="Unknown Source">Unknown Source</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="SUBMITTED">Submitted / New</option>
            <option value="UNDER_REVIEW">Under Review</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
          </select>

          <button
            onClick={fetchMapReports}
            className="p-1.5 text-slate-500 hover:text-slate-800 rounded-lg hover:bg-slate-100 transition"
            title="Refresh map"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Map Legend */}
      <div className="bg-white px-4 py-2.5 rounded-xl border border-slate-200/80 shadow-sm flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="font-semibold text-slate-800">Status Legend:</span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" />
          <span>New / Submitted</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
          <span>Repair In Progress</span>
        </span>
        <span className="flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
          <span>Resolved / Repaired</span>
        </span>
        <span className="ml-auto text-[11px] text-slate-600 font-mono">
          Showing {filteredReports.length} leaks
        </span>
      </div>

      {/* Main Leaflet Map View */}
      <div className="h-[68vh] w-full rounded-2xl overflow-hidden border border-slate-300 shadow-md relative">
        {loading ? (
          <div className="h-full flex items-center justify-center bg-slate-100">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aqua-600" />
          </div>
        ) : (
          <MapContainer
            center={
              filteredReports.length > 0 && filteredReports[0].latitude
                ? [filteredReports[0].latitude, filteredReports[0].longitude]
                : defaultCenter
            }
            zoom={14}
            scrollWheelZoom={true}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            {filteredReports.map((rep) => {
              if (!rep.latitude || !rep.longitude) return null;
              const icon = ICONS[rep.status] || ICONS.DEFAULT;

              return (
                <Marker key={rep.id} position={[rep.latitude, rep.longitude]} icon={icon}>
                  <Popup>
                    <div className="p-1 space-y-2 max-w-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-slate-900">{rep.category}</span>
                        <ReportStatusBadge status={rep.status} size="sm" />
                      </div>
                      <p className="text-xs text-slate-600 leading-snug">{rep.description}</p>
                      {rep.imageUrl && (
                        <img
                          src={rep.imageUrl}
                          alt="Leak preview"
                          className="w-full h-24 object-cover rounded-md"
                        />
                      )}
                      <div className="text-[10px] text-slate-600 border-t pt-1 flex justify-between">
                        <span>{rep.manualLocation || 'Community Location'}</span>
                        <span>{new Date(rep.observedAt).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </Popup>
                </Marker>
              );
            })}
          </MapContainer>
        )}
      </div>
    </div>
  );
}
