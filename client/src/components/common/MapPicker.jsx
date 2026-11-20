import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Navigation, MapPin, AlertCircle, HelpCircle } from 'lucide-react';

// Fix Leaflet's default marker icon issue in bundlers
const customMarkerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Component to handle map clicks and move pin
function LocationMarker({ position, setPosition, onLocationChange }) {
  const map = useMapEvents({
    click(e) {
      const newPos = [e.latlng.lat, e.latlng.lng];
      setPosition(newPos);
      if (onLocationChange) {
        onLocationChange(e.latlng.lat, e.latlng.lng);
      }
      map.flyTo(e.latlng, map.getZoom());
    },
  });

  return position ? (
    <Marker
      position={position}
      icon={customMarkerIcon}
      draggable={true}
      eventHandlers={{
        dragend(e) {
          const marker = e.target;
          const pos = marker.getLatLng();
          const newPos = [pos.lat, pos.lng];
          setPosition(newPos);
          if (onLocationChange) {
            onLocationChange(pos.lat, pos.lng);
          }
        },
      }}
    />
  ) : null;
}

export default function MapPicker({
  latitude,
  longitude,
  onLocationChange,
  manualLocation,
  onManualLocationChange,
}) {
  // Default center: Bangalore / Downtown coordinate or current props
  const defaultCenter = [12.9716, 77.5946];
  const [position, setPosition] = useState(
    latitude && longitude ? [latitude, longitude] : defaultCenter
  );
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);

  useEffect(() => {
    if (latitude && longitude) {
      setPosition([latitude, longitude]);
    }
  }, [latitude, longitude]);

  const requestGeolocation = () => {
    if (!('geolocation' in navigator)) {
      setGpsError('Geolocation is not supported by your browser.');
      return;
    }

    setGpsLoading(true);
    setGpsError(null);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setPosition([lat, lng]);
        if (onLocationChange) {
          onLocationChange(lat, lng);
        }
        setGpsLoading(false);
      },
      (err) => {
        console.warn('Geolocation error:', err);
        setGpsLoading(false);
        if (err.code === 1) {
          setGpsError('Location permission was denied. You can still set the pin manually on the map or enter a description.');
        } else if (err.code === 2) {
          setGpsError('Position unavailable. Please pick a location manually.');
        } else {
          setGpsError('Location request timed out. Please tap on the map to set location.');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000,
      }
    );
  };

  return (
    <div className="space-y-3">
      {/* Privacy Notice Bar */}
      <div className="flex items-center justify-between text-xs text-slate-500 bg-slate-50 p-2.5 rounded-lg border border-slate-200">
        <span className="flex items-center gap-1.5 font-medium text-slate-700">
          <MapPin className="w-3.5 h-3.5 text-aqua-600" />
          <span>Location is optional but helps field teams respond faster</span>
        </span>
        <button
          type="button"
          onClick={() => setShowPrivacyInfo(!showPrivacyInfo)}
          className="text-aqua-600 hover:text-aqua-700 flex items-center gap-1 text-[11px] underline"
        >
          <HelpCircle className="w-3 h-3" />
          <span>Why we ask</span>
        </button>
      </div>

      {showPrivacyInfo && (
        <div className="p-3 bg-aqua-50 border border-aqua-200 rounded-lg text-xs text-aqua-950 space-y-1">
          <p className="font-semibold">Transparent Location Privacy Policy:</p>
          <p>
            Your exact GPS coordinates are used exclusively to direct municipal plumbing technicians
            to the exact pipe rupture. We never expose your personal location to other citizens.
            If you prefer not to share GPS, you can manually type a landmark or street address below.
          </p>
        </div>
      )}

      {/* Geolocation Button & Manual Input */}
      <div className="flex flex-col sm:flex-row gap-2">
        <button
          type="button"
          onClick={requestGeolocation}
          disabled={gpsLoading}
          className="inline-flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-4 py-2.5 rounded-lg border border-slate-300 transition active:scale-95 disabled:opacity-50"
        >
          <Navigation className={`w-3.5 h-3.5 text-aqua-600 ${gpsLoading ? 'animate-spin' : ''}`} />
          <span>{gpsLoading ? 'Detecting GPS...' : 'Use My Current Location'}</span>
        </button>

        <input
          type="text"
          value={manualLocation || ''}
          onChange={(e) => onManualLocationChange && onManualLocationChange(e.target.value)}
          placeholder="Landmark or street address (e.g. Near Civic Park Gate 1)"
          className="flex-1 text-xs px-3 py-2.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500 focus:border-transparent"
        />
      </div>

      {gpsError && (
        <div className="flex items-start gap-2 p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{gpsError}</span>
        </div>
      )}

      {/* Interactive Leaflet Map */}
      <div className="h-64 w-full rounded-xl overflow-hidden border border-slate-300 shadow-inner relative">
        <MapContainer
          center={position || defaultCenter}
          zoom={14}
          scrollWheelZoom={false}
          className="h-full w-full"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <LocationMarker
            position={position}
            setPosition={setPosition}
            onLocationChange={onLocationChange}
          />
        </MapContainer>
        <div className="absolute bottom-2 left-2 z-[400] bg-white/90 backdrop-blur text-[11px] px-2 py-1 rounded shadow text-slate-700 font-mono">
          {position
            ? `Lat: ${position[0].toFixed(5)}, Lng: ${position[1].toFixed(5)}`
            : 'Click map to place pin'}
        </div>
      </div>
    </div>
  );
}
