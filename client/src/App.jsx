import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ConnectivityProvider } from './context/ConnectivityContext';

import Header from './components/common/Header';
import ConnectivityBanner from './components/common/ConnectivityBanner';
import InstallPrompt from './components/common/InstallPrompt';
import ProtectedRoute from './components/common/ProtectedRoute';

import CitizenDashboard from './pages/citizen/CitizenDashboard';
import CreateReport from './pages/citizen/CreateReport';
import ReportDetails from './pages/citizen/ReportDetails';
import PublicMap from './pages/citizen/PublicMap';

import AdminDashboard from './pages/admin/AdminDashboard';
import AdminReportDetail from './pages/admin/AdminReportDetail';
import AdminAnalytics from './pages/admin/AdminAnalytics';

import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ConnectivityProvider>
          <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800">
            <ConnectivityBanner />
            <Header />

            <main className="flex-1 pb-16">
              <Routes>
                {/* Citizen Routes */}
                <Route path="/" element={<CitizenDashboard />} />
                <Route path="/report/new" element={<CreateReport />} />
                <Route path="/report/:id" element={<ReportDetails />} />
                <Route path="/map" element={<PublicMap />} />

                {/* Authentication Routes */}
                <Route path="/login" element={<Login />} />
                <Route path="/user/login" element={<Login defaultPortal="user" />} />
                <Route path="/admin/login" element={<Login defaultPortal="admin" />} />
                <Route path="/register" element={<Register />} />

                {/* Protected Administrative & Maintenance Routes */}
                <Route
                  element={
                    <ProtectedRoute allowedRoles={['ADMINISTRATOR', 'MAINTENANCE']} />
                  }
                >
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/report/:id" element={<AdminReportDetail />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['ADMINISTRATOR']} />}>
                  <Route path="/admin/analytics" element={<AdminAnalytics />} />
                </Route>

                {/* Catch-all redirect */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            <InstallPrompt />

            <footer className="bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
                <span>
                  &copy; {new Date().getFullYear()} <strong>AquaWatch</strong> — Mobile Computing
                  Conservation Platform
                </span>
                <span className="text-[11px] text-slate-400">
                  Offline-First Architecture • IndexedDB Dexie • Leaflet Maps • PostgreSQL
                </span>
              </div>
            </footer>
          </div>
        </ConnectivityProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
