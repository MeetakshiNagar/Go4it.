import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, formatDate } from '../services/api.js';

export default function ProfileSettingsPage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  if (!user) {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1D2B27]">
          Sign in to manage Profile & Settings
        </h2>
        <p className="text-sm text-[#53645F]">
          Manage your account credentials, password security, and career profile settings.
        </p>
        <Link
          to="/auth"
          state={{ from: '/profile' }}
          className="inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg"
        >
          Sign In
        </Link>
      </div>
    );
  }

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/auth/account', {
        method: 'PATCH',
        body: {
          name,
          currentPassword: newPassword ? currentPassword : undefined,
          newPassword: newPassword || undefined,
        },
      });
      await refreshUser();
      setCurrentPassword('');
      setNewPassword('');
      setFeedback('Account settings updated successfully.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
          Profile & Account Settings
        </h2>
        <p className="text-sm text-[#53645F] mt-1">
          Manage your account credentials and privacy preferences.
        </p>
      </div>

      <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-[#EDF4F1] text-sm">
          <div>
            <div className="text-xs text-[#53645F]">Email Address</div>
            <div className="font-medium text-[#1D2B27] mt-0.5">{user.email}</div>
          </div>
          <div>
            <div className="text-xs text-[#53645F]">Account Role</div>
            <div className="font-medium text-[#1B7A6D] mt-0.5">{user.role}</div>
          </div>
          <div>
            <div className="text-xs text-[#53645F]">Member Since</div>
            <div className="font-mono tabular-nums text-[#1D2B27] mt-0.5">
              {formatDate(user.createdAt)}
            </div>
          </div>
        </div>

        {error && (
          <div className="text-xs text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] rounded-lg p-3">
            {error}
          </div>
        )}
        {feedback && (
          <div className="text-xs text-[#1B7A6D] bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg p-3 font-medium">
            {feedback}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="settings-name" className="block text-xs font-medium text-[#1D2B27] mb-1">
              Display Name
            </label>
            <input
              id="settings-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
            />
          </div>

          <div className="pt-3 border-t border-[#EDF4F1] space-y-3">
            <div className="text-xs font-semibold text-[#1D2B27]">
              Change Password (Optional)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#53645F] mb-1">Current Password</label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#53645F] mb-1">New Password (min 8 chars)</label>
                <input
                  type="password"
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <Link
              to="/analysis"
              className="text-xs font-medium text-[#1B7A6D] hover:underline"
            >
              Edit Academic & Skill Profile →
            </Link>

            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </section>

      <section className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-5 space-y-2 text-xs text-[#53645F]">
        <div className="font-semibold text-[#1D2B27]">Privacy & Security Safeguards</div>
        <p className="leading-relaxed">
          Your personal academic profile, uploaded resume files, saved opportunities, and application notes are accessible only to your authenticated session via HTTP-only cookies. Go4it never exposes individual candidate data in public analytics.
        </p>
      </section>
    </div>
  );
}
