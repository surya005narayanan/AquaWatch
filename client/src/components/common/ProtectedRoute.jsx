import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function ProtectedRoute({ allowedRoles = [] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-aqua-600"></div>
      </div>
    );
  }

  if (!user) {
    const isAdminRoute = allowedRoles.some((r) =>
      ['ADMINISTRATOR', 'MAINTENANCE'].includes(r)
    );
    return <Navigate to={isAdminRoute ? '/admin/login' : '/user/login'} replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <div className="max-w-md mx-auto my-12 p-6 bg-white rounded-xl shadow-md border border-rose-200 text-center">
        <h2 className="text-xl font-bold text-rose-700 mb-2">Access Restricted</h2>
        <p className="text-sm text-slate-600 mb-4">
          Your account role (<span className="font-semibold">{user.role}</span>) does not have
          permission to access this administrative portal.
        </p>
        <Navigate to="/" replace />
      </div>
    );
  }

  return <Outlet />;
}
