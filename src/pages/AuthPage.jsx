import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import BrandMark from '../components/BrandMark.jsx';

export default function AuthPage() {
  const { user, login, register, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const requestedReturnTo = location.state?.from || null;

  const [accountType, setAccountType] = useState(
    requestedReturnTo === '/admin' ? 'admin' : 'student'
  ); // 'student' | 'admin'
  const [studentMode, setStudentMode] = useState('login'); // 'login' | 'register'
  const [adminMode, setAdminMode] = useState('login'); // 'login' | 'setup'
  const [adminStatus, setAdminStatus] = useState({
    hasAdmin: true,
    requiresPasscode: false,
    canClaimFirstAdmin: false,
  });
  const [form, setForm] = useState({ name: '', email: '', password: '', passcode: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      if (requestedReturnTo) {
        navigate(requestedReturnTo, { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    }
  }, [user, navigate, requestedReturnTo]);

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
      if (accountType === 'student') {
        if (studentMode === 'login') {
          const loggedUser = await login({ email: form.email, password: form.password });
          navigate(
            requestedReturnTo || (loggedUser.role === 'ADMIN' ? '/admin' : '/dashboard'),
            { replace: true }
          );
        } else {
          await register({ name: form.name, email: form.email, password: form.password });
          navigate(requestedReturnTo || '/dashboard', { replace: true });
        }
      } else if (adminMode === 'login') {
        const loggedUser = await login({ email: form.email, password: form.password });
        if (loggedUser.role !== 'ADMIN') {
          await logout();
          setError(
            'This account does not have administrator privileges. Sign in under the Student option or use an authorized administrator account.'
          );
          return;
        }
        navigate(requestedReturnTo || '/admin', { replace: true });
      } else {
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
        navigate('/admin', { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const isRegistrationForm =
    (accountType === 'student' && studentMode === 'register') ||
    (accountType === 'admin' && adminMode === 'setup');

  return (
    <div className="max-w-md mx-auto py-8 space-y-4">
      <div className="bg-white border border-[#DCEAE5] rounded-2xl p-7 space-y-6">
        <div className="flex items-center gap-3">
          <BrandMark size={34} />
          <div>
            <h2 className="font-display text-xl font-bold text-[#1D2B27]">
              {accountType === 'admin'
                ? adminMode === 'setup'
                  ? 'Protected Administrator Setup'
                  : 'Administrator Sign In'
                : studentMode === 'register'
                ? 'Create your student account'
                : 'Sign in to Go4it'}
            </h2>
            <p className="text-xs text-[#53645F]">
              Glimpse. Grasp. Grow. — Select your account type
            </p>
          </div>
        </div>

        {/* Account Type Selector: Student vs Admin */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-[#F7FAF9] border border-[#E1ECE8] rounded-xl">
          <button
            type="button"
            onClick={() => {
              setAccountType('student');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              accountType === 'student'
                ? 'bg-[#35B6A4] text-white'
                : 'text-[#53645F] hover:text-[#1D2B27]'
            }`}
          >
            Student
          </button>
          <button
            type="button"
            onClick={() => {
              setAccountType('admin');
              setAdminMode('login');
              setError('');
            }}
            className={`py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              accountType === 'admin'
                ? 'bg-[#35B6A4] text-white'
                : 'text-[#53645F] hover:text-[#1D2B27]'
            }`}
          >
            Admin
          </button>
        </div>

        {/* Sub-mode selector */}
        {accountType === 'student' ? (
          <div className="flex items-center gap-1 p-1 bg-[#F7FAF9] border border-[#E1ECE8] rounded-lg">
            <button
              type="button"
              onClick={() => {
                setStudentMode('login');
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                studentMode === 'login'
                  ? 'bg-white text-[#1D2B27] shadow-xs'
                  : 'text-[#53645F] hover:text-[#1D2B27]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setStudentMode('register');
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                studentMode === 'register'
                  ? 'bg-white text-[#1D2B27] shadow-xs'
                  : 'text-[#53645F] hover:text-[#1D2B27]'
              }`}
            >
              Create Account
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {adminStatus.canClaimFirstAdmin && (
              <div className="flex items-center gap-1 p-1 bg-[#F7FAF9] border border-[#E1ECE8] rounded-lg">
                <button
                  type="button"
                  onClick={() => {
                    setAdminMode('login');
                    setError('');
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    adminMode === 'login'
                      ? 'bg-white text-[#1D2B27] shadow-xs'
                      : 'text-[#53645F] hover:text-[#1D2B27]'
                  }`}
                >
                  Admin Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminMode('setup');
                    setError('');
                  }}
                  className={`flex-1 py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    adminMode === 'setup'
                      ? 'bg-white text-[#1D2B27] shadow-xs'
                      : 'text-[#53645F] hover:text-[#1D2B27]'
                  }`}
                >
                  Admin Bootstrap
                </button>
              </div>
            )}

            <div className="text-xs text-[#53645F] bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg px-3.5 py-2.5 leading-relaxed">
              {adminMode === 'setup'
                ? adminStatus.hasAdmin
                  ? 'Administrator registration is protected. Enter your configured bootstrap passcode to claim admin access.'
                  : 'No administrator exists yet. Create the initial protected administrator account.'
                : 'Sign in with an existing administrator account to access the Go4it Admin Governance Portal. Public admin registration is disabled.'}
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="text-xs text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg px-3.5 py-2.5"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegistrationForm && (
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
                placeholder={accountType === 'admin' ? 'Go4it Administrator' : 'Ananya Sharma'}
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
              placeholder={accountType === 'admin' ? 'admin@go4it.org' : 'student@university.edu'}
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

          {accountType === 'admin' && adminMode === 'setup' && adminStatus.requiresPasscode && (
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
              : accountType === 'admin'
              ? adminMode === 'setup'
                ? 'Initialize Administrator'
                : 'Sign In to Admin Portal'
              : studentMode === 'register'
              ? 'Create Student Account'
              : 'Sign In'}
          </button>
        </form>

        <div className="pt-2 border-t border-[#EDF4F1] flex flex-col items-center gap-2 text-xs text-[#53645F]">
          <Link to="/explore" className="font-medium text-[#1B7A6D] hover:underline">
            Explore opportunities without an account →
          </Link>
          <span>Sessions are secured with HTTP-only cookies and encrypted passwords.</span>
        </div>
      </div>
    </div>
  );
}
