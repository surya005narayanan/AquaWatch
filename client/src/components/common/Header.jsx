import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useConnectivity } from '../../context/ConnectivityContext';
import {
  Droplet,
  MapPin,
  ShieldAlert,
  BarChart3,
  LogIn,
  LogOut,
  User,
  Shield,
  Menu,
  X,
  Wifi,
  WifiOff,
  RefreshCw,
  PlusCircle,
} from 'lucide-react';

export default function Header() {
  const { user, logout, isAdmin, isMaintenance } = useAuth();
  const { isFullyConnected, isBrowserOnline, isBackendReachable, isSyncing, pendingCount } =
    useConnectivity();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { to: '/', label: 'Citizen Portal', icon: Droplet },
    { to: '/report/new', label: 'Report Leak', icon: PlusCircle, highlight: true },
    { to: '/map', label: 'Community Map', icon: MapPin },
    ...(isAdmin || isMaintenance
      ? [
          { to: '/admin', label: 'Admin Dashboard', icon: ShieldAlert },
          { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
        ]
      : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-aqua-600 to-teal-500 flex items-center justify-center text-white shadow-md shadow-aqua-500/20 group-hover:scale-105 transition-transform">
              <Droplet className="w-5 h-5 fill-white" />
            </div>
            <div>
              <span className="font-bold text-lg text-slate-900 tracking-tight flex items-center gap-1">
                Aqua<span className="text-aqua-600">Watch</span>
              </span>
              <span className="block text-[10px] uppercase tracking-wider text-slate-600 font-semibold -mt-1">
                Water Conservation
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-1">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = location.pathname === link.to;

              if (link.highlight) {
                return (
                  <Link
                    key={link.to}
                    to={link.to}
                    className="inline-flex items-center gap-1.5 bg-aqua-600 hover:bg-aqua-700 text-white text-sm font-medium px-3.5 py-1.5 rounded-lg shadow-sm hover:shadow transition ml-2"
                  >
                    <Icon className="w-4 h-4" />
                    <span>{link.label}</span>
                  </Link>
                );
              }

              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                    isActive
                      ? 'bg-aqua-50 text-aqua-700 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{link.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right items: Connectivity Pill & User Controls */}
          <div className="hidden sm:flex items-center gap-3">
            {/* Live Connectivity Status Pill */}
            <div
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                !isBrowserOnline
                  ? 'bg-rose-50 text-rose-700 border-rose-200'
                  : !isBackendReachable
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : isSyncing
                  ? 'bg-sky-50 text-sky-700 border-sky-200'
                  : 'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}
              title={
                !isBrowserOnline
                  ? 'Device is offline'
                  : !isBackendReachable
                  ? 'Backend unreachable'
                  : isSyncing
                  ? 'Sync in progress'
                  : 'Online & synchronized'
              }
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  !isBrowserOnline
                    ? 'bg-rose-500'
                    : !isBackendReachable
                    ? 'bg-amber-500'
                    : isSyncing
                    ? 'bg-sky-500 animate-spin'
                    : 'bg-emerald-500 animate-aqua-pulse'
                }`}
              />
              <span>
                {!isBrowserOnline
                  ? 'Offline'
                  : !isBackendReachable
                  ? 'Server Degraded'
                  : isSyncing
                  ? 'Syncing'
                  : 'Online'}
              </span>
              {pendingCount > 0 && (
                <span className="ml-1 px-1.5 py-0.2 bg-amber-200 text-amber-900 rounded-full text-[10px] font-bold">
                  {pendingCount}
                </span>
              )}
            </div>

            {/* User Account / Auth */}
            {user ? (
              <div className="flex items-center gap-2 border-l border-slate-200 pl-3">
                <div className="text-right">
                  <div className="text-xs font-semibold text-slate-800 line-clamp-1">
                    {user.name}
                  </div>
                  <div className="text-[10px] text-aqua-600 font-medium">
                    {user.role}
                  </div>
                </div>
                <button
                  onClick={logout}
                  title="Sign Out"
                  className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/user/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-aqua-600 border border-slate-300 hover:border-aqua-500 px-3 py-1.5 rounded-lg transition"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>User Sign In</span>
                </Link>
                <Link
                  to="/admin/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 px-3 py-1.5 rounded-lg transition"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin Portal</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="flex items-center gap-2 md:hidden">
            {/* Mobile Connectivity Indicator */}
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                !isBrowserOnline
                  ? 'bg-rose-500'
                  : !isBackendReachable
                  ? 'bg-amber-500'
                  : isSyncing
                  ? 'bg-sky-500 animate-spin'
                  : 'bg-emerald-500 animate-aqua-pulse'
              }`}
            />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 pt-2 pb-4 space-y-2">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = location.pathname === link.to;

            return (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium ${
                  isActive
                    ? 'bg-aqua-50 text-aqua-700 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{link.label}</span>
              </Link>
            );
          })}

          <div className="border-t border-slate-100 pt-3">
            {user ? (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-slate-800">{user.name}</div>
                  <div className="text-xs text-aqua-600 font-medium">{user.role}</div>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                  className="flex items-center gap-1 text-xs text-rose-600 font-medium px-2 py-1 bg-rose-50 rounded"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link
                  to="/user/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 py-2 bg-aqua-600 text-white rounded-lg text-xs font-semibold"
                >
                  <User className="w-3.5 h-3.5" />
                  <span>User Sign In</span>
                </Link>
                <Link
                  to="/admin/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-1.5 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>Admin Portal</span>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
