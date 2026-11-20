import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useConnectivity } from '../../context/ConnectivityContext';
import {
  saveDraft,
  enqueueSyncReport,
  generateClientReportId,
  db,
  deleteDraft,
} from '../../database/db';
import MapPicker from '../../components/common/MapPicker';
import {
  Droplet,
  Camera,
  Upload,
  X,
  MapPin,
  Clock,
  Save,
  Send,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  Image as ImageIcon,
} from 'lucide-react';

const CATEGORIES = [
  { id: 'Pipe Leakage', label: 'Pipe Leakage', desc: 'Ruptured sidewalk or exposed pipe joint' },
  { id: 'Overflowing Tap', label: 'Overflowing Tap', desc: 'Broken faucet or communal fountain' },
  { id: 'Damaged Public Water Line', label: 'Damaged Public Water Line', desc: 'Major municipal main fissure' },
  { id: 'Water Tank Overflow', label: 'Water Tank Overflow', desc: 'Public or commercial storage tank spill' },
  { id: 'Unknown Source', label: 'Unknown Source', desc: 'Water surfacing from ground / pavement' },
  { id: 'Other', label: 'Other', desc: 'Any other anomalous water conservation issue' },
];

export default function CreateReport() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const draftIdParam = searchParams.get('draftId');

  const { isFullyConnected, triggerSync } = useConnectivity();

  // Form State
  const [clientReportId, setClientReportId] = useState(() => generateClientReportId());
  const [category, setCategory] = useState('Pipe Leakage');
  const [description, setDescription] = useState('');
  const [photoData, setPhotoData] = useState(null);
  const [latitude, setLatitude] = useState(null);
  const [longitude, setLongitude] = useState(null);
  const [manualLocation, setManualLocation] = useState('');
  const [observedAt, setObservedAt] = useState(
    new Date().toISOString().slice(0, 16) // format YYYY-MM-DDTHH:mm
  );

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [error, setError] = useState(null);

  const fileInputRef = useRef(null);

  // Restore draft if draftId is specified or check for existing drafts
  useEffect(() => {
    async function loadExistingDraft() {
      if (draftIdParam) {
        const draft = await db.drafts
          .where('clientReportId')
          .equals(draftIdParam)
          .first();
        if (draft) {
          setClientReportId(draft.clientReportId);
          if (draft.category) setCategory(draft.category);
          if (draft.description) setDescription(draft.description);
          if (draft.photoData) setPhotoData(draft.photoData);
          if (draft.latitude) setLatitude(draft.latitude);
          if (draft.longitude) setLongitude(draft.longitude);
          if (draft.manualLocation) setManualLocation(draft.manualLocation);
          if (draft.observedAt) setObservedAt(draft.observedAt.slice(0, 16));
        }
      }
    }
    loadExistingDraft();
  }, [draftIdParam]);

  // Handle Photo Picker (Camera or File)
  const handlePhotoSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Image size exceeds 10MB limit. Please choose a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      setPhotoData(event.target?.result);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = () => {
    setPhotoData(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Save as Draft (Module 1)
  const handleSaveDraft = async () => {
    try {
      setSaving(true);
      setError(null);

      await saveDraft({
        clientReportId,
        category,
        description,
        photoData,
        latitude,
        longitude,
        manualLocation,
        observedAt: new Date(observedAt).toISOString(),
      });

      setFeedback({
        type: 'success',
        message: 'Draft saved securely in your browser IndexedDB.',
      });

      setTimeout(() => {
        navigate('/');
      }, 1200);
    } catch (err) {
      console.error('Save draft error:', err);
      setError('Failed to save draft locally: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  // Submit Report (Module 1 & 2)
  const handleSubmitReport = async (e) => {
    e.preventDefault();

    if (!category) {
      setError('Please select a leak category.');
      return;
    }

    if (!description.trim()) {
      setError('Please provide a short description of the leak.');
      return;
    }

    try {
      setSaving(true);
      setError(null);

      const reportPayload = {
        clientReportId,
        category,
        description: description.trim(),
        photoData,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        manualLocation: manualLocation.trim() || null,
        observedAt: new Date(observedAt).toISOString(),
      };

      // 1. Always enqueue into IndexedDB first (guarantees offline resilience & zero data loss)
      await enqueueSyncReport(reportPayload);

      // 2. If online, trigger immediate foreground sync
      if (isFullyConnected) {
        setFeedback({
          type: 'info',
          message: 'Transmitting report to municipal server...',
        });
        await triggerSync(true);
        setFeedback({
          type: 'success',
          message: 'Report submitted and synchronized successfully!',
        });
      } else {
        setFeedback({
          type: 'offline',
          message:
            'You are currently offline. Report has been saved in IndexedDB and queued for automatic sync when connectivity returns!',
        });
      }

      setTimeout(() => {
        navigate('/');
      }, 1500);
    } catch (err) {
      console.error('Submit report error:', err);
      setError('Error submitting report: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          Report Water Leakage
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Every report helps prevent water loss and repairs damaged public utility pipelines.
        </p>
      </div>

      {feedback && (
        <div
          className={`p-4 rounded-xl border mb-6 flex items-start gap-3 ${
            feedback.type === 'offline'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : feedback.type === 'info'
              ? 'bg-sky-50 border-sky-200 text-sky-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <div className="text-sm font-medium">{feedback.message}</div>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 mb-6 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
          <div className="text-sm font-medium">{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmitReport} className="space-y-6">
        {/* 1. Leak Category */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <label className="block text-sm font-bold text-slate-900">
            1. Select Leak Category <span className="text-rose-500">*</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <button
                  type="button"
                  key={cat.id}
                  onClick={() => setCategory(cat.id)}
                  className={`text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-aqua-600 bg-aqua-50/60 ring-2 ring-aqua-500/30'
                      : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/50'
                  }`}
                >
                  <div className="font-semibold text-xs text-slate-900">{cat.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{cat.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Description */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <label className="block text-sm font-bold text-slate-900">
            2. Leakage Description <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the severity, water volume, flow direction, whether it is causing traffic disruption or pooling near electrical units..."
            className="w-full text-xs sm:text-sm p-3.5 bg-slate-50/50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua-500 focus:border-transparent transition"
          />
        </div>

        {/* 3. Photograph Capture / Upload */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-bold text-slate-900">
              3. Leak Photo <span className="text-xs font-normal text-slate-600">(Recommended)</span>
            </label>
            <span className="text-xs text-slate-600">Preserved offline in IndexedDB</span>
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handlePhotoSelect}
            accept="image/*"
            capture="environment"
            className="hidden"
          />

          {photoData ? (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 max-h-72 flex justify-center bg-slate-900/5">
              <img src={photoData} alt="Leak preview" className="object-contain max-h-72 w-auto" />
              <button
                type="button"
                onClick={removePhoto}
                className="absolute top-2 right-2 bg-rose-600 text-white p-1.5 rounded-full shadow hover:bg-rose-700 transition"
                title="Remove photo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed border-slate-200 hover:border-aqua-500 hover:bg-aqua-50/30 rounded-xl transition group"
              >
                <div className="w-10 h-10 rounded-full bg-aqua-50 group-hover:bg-aqua-100 text-aqua-600 flex items-center justify-center transition">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold text-slate-800">Take Photo</div>
                  <div className="text-[10px] text-slate-500">Camera capture</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex flex-col items-center justify-center gap-2 p-5 border-2 border-dashed border-slate-200 hover:border-aqua-500 hover:bg-aqua-50/30 rounded-xl transition group"
              >
                <div className="w-10 h-10 rounded-full bg-slate-100 group-hover:bg-slate-200 text-slate-600 flex items-center justify-center transition">
                  <Upload className="w-5 h-5" />
                </div>
                <div className="text-center">
                  <div className="text-xs font-bold text-slate-800">Upload File</div>
                  <div className="text-[10px] text-slate-500">From gallery / disk</div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* 4. Location Pinning (Map & Geolocation) */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <label className="block text-sm font-bold text-slate-900">
            4. Geographic Location
          </label>
          <MapPicker
            latitude={latitude}
            longitude={longitude}
            onLocationChange={(lat, lng) => {
              setLatitude(lat);
              setLongitude(lng);
            }}
            manualLocation={manualLocation}
            onManualLocationChange={setManualLocation}
          />
        </div>

        {/* 5. Observation Timestamp */}
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-2">
          <label className="block text-sm font-bold text-slate-900">
            5. Observation Time
          </label>
          <input
            type="datetime-local"
            value={observedAt}
            onChange={(e) => setObservedAt(e.target.value)}
            className="text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-aqua-500 text-slate-700"
          />
        </div>

        {/* Unique Client ID Tracking Display */}
        <div className="text-center">
          <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-3 py-1 rounded-full">
            Idempotency Key: {clientReportId}
          </span>
        </div>

        {/* 6. Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold py-3 px-6 rounded-xl transition active:scale-95 disabled:opacity-50 text-sm shadow-sm"
          >
            <Save className="w-4 h-4 text-slate-500" />
            <span>Save as Draft</span>
          </button>

          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-aqua-600 to-teal-600 hover:from-aqua-700 hover:to-teal-700 text-white font-bold py-3 px-6 rounded-xl transition active:scale-95 disabled:opacity-50 text-sm shadow-md shadow-aqua-600/25"
          >
            <Send className="w-4 h-4" />
            <span>{saving ? 'Processing...' : 'Submit Leak Report'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
