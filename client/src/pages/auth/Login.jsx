import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Droplet, LogIn, AlertCircle, Shield, Wrench, User } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please provide email and password.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const user = await login(email, password);
      if (user.role === 'ADMINISTRATOR' || user.role === 'MAINTENANCE') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillCredentials = (demoEmail, demoPw) => {
    setEmail(demoEmail);
    setPassword(demoPw);
    setError(null);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-6">
        <div className="text-center">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-aqua-600 to-teal-500 mx-auto flex items-center justify-center text-white shadow-lg shadow-aqua-500/20 mb-3">
            <Droplet className="w-6 h-6 fill-white" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight">
            Sign in to AquaWatch
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Access citizen reporting, maintenance tracking, or municipal management
          </p>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-medium flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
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
            className="w-full flex items-center justify-center gap-2 bg-aqua-600 hover:bg-aqua-700 text-white font-bold py-2.5 px-4 rounded-xl text-xs transition active:scale-95 disabled:opacity-50 shadow-md shadow-aqua-600/20"
          >
            <LogIn className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
          </button>
        </form>

        {/* Demo Accounts Quick-Fill Section */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block text-center">
            Demo Evaluation Accounts (1-Click Fill)
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => fillCredentials('admin@aquawatch.org', 'admin123')}
              className="p-2.5 rounded-xl border border-slate-200 hover:border-purple-300 hover:bg-purple-50/50 text-left transition group"
            >
              <div className="flex items-center gap-1.5 text-purple-700 font-bold text-xs">
                <Shield className="w-3.5 h-3.5" />
                <span>Admin</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">Sarah Connor</div>
            </button>

            <button
              type="button"
              onClick={() => fillCredentials('worker1@aquawatch.org', 'worker123')}
              className="p-2.5 rounded-xl border border-slate-200 hover:border-orange-300 hover:bg-orange-50/50 text-left transition group"
            >
              <div className="flex items-center gap-1.5 text-orange-700 font-bold text-xs">
                <Wrench className="w-3.5 h-3.5" />
                <span>Technician</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">Carlos Mendez</div>
            </button>

            <button
              type="button"
              onClick={() => fillCredentials('citizen@aquawatch.org', 'citizen123')}
              className="p-2.5 rounded-xl border border-slate-200 hover:border-blue-300 hover:bg-blue-50/50 text-left transition group"
            >
              <div className="flex items-center gap-1.5 text-blue-700 font-bold text-xs">
                <User className="w-3.5 h-3.5" />
                <span>Citizen</span>
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5 truncate">Elena Rostova</div>
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="text-aqua-600 font-bold hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
}
