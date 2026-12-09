import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Droplet, LogIn, AlertCircle, Shield, User, Wrench } from 'lucide-react';

export default function Login({ defaultPortal = 'user' }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { login } = useAuth();

  const initialPortal =
    searchParams.get('portal') === 'admin'
      ? 'admin'
      : searchParams.get('portal') === 'user'
      ? 'user'
      : defaultPortal;

  const [portal, setPortal] = useState(initialPortal);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [wrongPortalTarget, setWrongPortalTarget] = useState(null);

  useEffect(() => {
    setPortal(initialPortal);
    setError(null);
    setWrongPortalTarget(null);
  }, [initialPortal]);

  const switchPortal = (target) => {
    setPortal(target);
    setError(null);
    setWrongPortalTarget(null);
    setEmail('');
    setPassword('');
    setSearchParams({ portal: target }, { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    const allowedRoles =
      portal === 'admin' ? ['ADMINISTRATOR', 'MAINTENANCE'] : ['CITIZEN'];

    try {
      setLoading(true);
      setError(null);
      setWrongPortalTarget(null);
      const user = await login(email, password, allowedRoles);
      if (user.role === 'ADMINISTRATOR' || user.role === 'MAINTENANCE') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
      if (err.code === 'WRONG_PORTAL') {
        setWrongPortalTarget(err.actualRole === 'CITIZEN' ? 'user' : 'admin');
      }
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (demoEmail, demoPw) => {
    setEmail(demoEmail);
    setPassword(demoPw);
    setError(null);
    setWrongPortalTarget(null);
  };

  const isAdminPortal = portal === 'admin';

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-10">
      <div className="max-w-md w-full space-y-5">
        {/* Clean Brand Header */}
        <div className="text-center space-y-1.5">
          <div
            className={`w-11 h-11 rounded-2xl mx-auto flex items-center justify-center text-white shadow-md transition-colors ${
              isAdminPortal
                ? 'bg-slate-900 shadow-slate-900/20'
                : 'bg-gradient-to-tr from-aqua-600 to-teal-500 shadow-aqua-500/20'
            }`}
          >
            {isAdminPortal ? (
              <Shield className="w-5 h-5" />
            ) : (
              <Droplet className="w-5 h-5 fill-white" />
            )}
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
            {isAdminPortal ? 'Admin Portal' : 'User Portal'}
          </h1>
          <p className="text-xs text-slate-500">
            {isAdminPortal
              ? 'Receive, verify, and manage citizen water leakage reports'
              : 'Sign in to submit water leakage reports and track repairs'}
          </p>
        </div>

        {/* Clean Portal Switcher */}
        <div className="grid grid-cols-2 p-1 bg-slate-200/70 rounded-xl">
          <button
            type="button"
            onClick={() => switchPortal('user')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
              !isAdminPortal
                ? 'bg-white text-aqua-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>User / Citizen</span>
          </button>

          <button
            type="button"
            onClick={() => switchPortal('admin')}
            className={`flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-semibold transition-all ${
              isAdminPortal
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin / Operations</span>
          </button>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
            {wrongPortalTarget && (
              <button
                type="button"
                onClick={() => {
                  const savedEmail = email;
                  const savedPw = password;
                  setPortal(wrongPortalTarget);
                  setSearchParams({ portal: wrongPortalTarget }, { replace: true });
                  setEmail(savedEmail);
                  setPassword(savedPw);
                  setError(null);
                  setWrongPortalTarget(null);
                }}
                className="text-xs font-bold underline text-rose-900 hover:text-rose-700 ml-6"
              >
                Switch to {wrongPortalTarget === 'admin' ? 'Admin Portal' : 'User Portal'}
              </button>
            )}
          </div>
        )}

        {/* Clean Sign-In Card */}
        <form
          onSubmit={handleSubmit}
          className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={isAdminPortal ? 'admin@aquawatch.org' : 'citizen@aquawatch.org'}
              required
              className="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="w-full text-xs px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-aqua-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full flex items-center justify-center gap-2 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition active:scale-95 disabled:opacity-50 shadow-sm ${
              isAdminPortal
                ? 'bg-slate-900 hover:bg-slate-800'
                : 'bg-aqua-600 hover:bg-aqua-700'
            }`}
          >
            <LogIn className="w-4 h-4" />
            <span>
              {loading
                ? 'Signing in...'
                : isAdminPortal
                ? 'Sign In to Admin Portal'
                : 'Sign In to User Portal'}
            </span>
          </button>

          {/* Subtle Demo Quick-Fill for Selected Portal Only */}
          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
            <span>Demo credentials:</span>
            {isAdminPortal ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fillCredentials('admin@aquawatch.org', 'admin123')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                >
                  <Shield className="w-3 h-3" />
                  <span>Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => fillCredentials('worker1@aquawatch.org', 'worker123')}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition"
                >
                  <Wrench className="w-3 h-3" />
                  <span>Technician</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fillCredentials('citizen@aquawatch.org', 'citizen123')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-aqua-50 hover:bg-aqua-100 text-aqua-700 font-semibold transition"
              >
                <User className="w-3 h-3" />
                <span>Fill Demo Citizen</span>
              </button>
            )}
          </div>
        </form>

        {/* Footer link (Citizen registration only on User Portal) */}
        {!isAdminPortal && (
          <div className="text-center text-xs text-slate-500">
            New user?{' '}
            <Link to="/register" className="text-aqua-600 font-bold hover:underline">
              Create a citizen account
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
