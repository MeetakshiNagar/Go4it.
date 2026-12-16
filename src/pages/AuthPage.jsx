import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import BrandMark from '../components/BrandMark.jsx';

export default function AuthPage() {
  const { user, login, register, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'admin-setup'
  const [adminStatus, setAdminStatus] = useState({ hasAdmin: true, requiresPasscode: false, canClaimFirstAdmin: false });
  const [form, setForm] = useState({ name: '', email: '', password: '', passcode: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  useEffect(() => {
    apiRequest('/api/auth/admin-status')
      .then((res) => setAdminStatus(res))
      .catch(() => {});
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email, password: form.password });
      } else if (mode === 'register') {
        await register({ name: form.name, email: form.email, password: form.password });
      } else if (mode === 'admin-setup') {
        await apiRequest('/api/auth/claim-admin', {
          method: 'POST',
          body: {
            name: form.name || 'Go4it Administrator',
            email: form.email,
            password: form.password,
            passcode: form.passcode || undefined,
          },
        });
        await refreshUser();
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white border border-[#DCEAE5] rounded-2xl p-7 space-y-6">
        <div className="flex items-center gap-3">
          <BrandMark size={34} />
          <div>
            <h2 className="font-display text-xl font-bold text-[#1D2B27]">
              {mode === 'login'
                ? 'Sign in to Go4it'
                : mode === 'register'
                ? 'Create your student account'
                : 'Claim Administrator Access'}
            </h2>
            <p className="text-xs text-[#53645F]">
              Glimpse. Grasp. Grow. — Career intelligence workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#F7FAF9] border border-[#E1ECE8] rounded-lg">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              mode === 'login' ? 'bg-white text-[#1D2B27] shadow-xs' : 'text-[#53645F] hover:text-[#1D2B27]'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              mode === 'register' ? 'bg-white text-[#1D2B27] shadow-xs' : 'text-[#53645F] hover:text-[#1D2B27]'
            }`}
          >
            Create Account
          </button>
          {adminStatus.canClaimFirstAdmin && (
            <button
              type="button"
              onClick={() => {
                setMode('admin-setup');
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                mode === 'admin-setup'
                  ? 'bg-white text-[#1D2B27] shadow-xs'
                  : 'text-[#53645F] hover:text-[#1D2B27]'
              }`}
            >
              Admin Setup
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="text-xs text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg px-3.5 py-2.5"
          >
            {error}
          </div>
        )}

        {mode === 'admin-setup' && (
          <div className="text-xs text-[#53645F] bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg px-3.5 py-2.5 leading-relaxed">
            {adminStatus.hasAdmin
              ? 'Enter your configured administrator bootstrap passcode to claim admin access.'
              : 'No administrator account exists yet. Create the initial administrator account to unlock governance tools.'}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {(mode === 'register' || mode === 'admin-setup') && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#1D2B27] mb-1.5">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ananya Sharma"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#1D2B27] mb-1.5">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="student@university.edu"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
            />
          </div>

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#1D2B27] mb-1.5">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={8}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 8 characters"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
            />
          </div>

          {mode === 'admin-setup' && adminStatus.requiresPasscode && (
            <div>
              <label htmlFor="auth-passcode" className="block text-xs font-medium text-[#1D2B27] mb-1.5">
                Bootstrap Passcode
              </label>
              <input
                id="auth-passcode"
                type="password"
                required
                value={form.passcode}
                onChange={(e) => setForm({ ...form, passcode: e.target.value })}
                placeholder="Configured admin bootstrap passcode"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : mode === 'register'
              ? 'Create Account'
              : 'Initialize Administrator'}
          </button>
        </form>

        <p className="text-xs text-[#53645F] text-center">
          Sessions are secured with HTTP-only cookies and encrypted passwords.
        </p>
      </div>
    </div>
  );
}
