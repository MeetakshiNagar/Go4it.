import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookmarkMinus, Calendar, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiRequest,
  daysUntil,
  formatDate,
  formatOpportunityType,
  formatWorkMode,
} from '../services/api.js';

export default function SavedApplicationsPage() {
  const { user, refreshUnreadCount } = useAuth();
  const [saved, setSaved] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadWorkspace = async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [savedRes, appsRes] = await Promise.all([
        apiRequest('/api/workspace/saved'),
        apiRequest('/api/workspace/applications'),
      ]);
      setSaved(savedRes.saved || []);
      setApplications(appsRes.applications || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [user?.id]);

  const handleUnsave = async (opportunityId) => {
    try {
      await apiRequest(`/api/workspace/saved/${opportunityId}`, { method: 'DELETE' });
      setSaved((prev) => prev.filter((item) => item.opportunity.id !== opportunityId));
    } catch (err) {
      setError(err.message);
    }
  };

  const handleStartTracking = async (opportunityId) => {
    try {
      const res = await apiRequest('/api/workspace/applications', {
        method: 'POST',
        body: { opportunityId, status: 'PLANNED' },
      });
      setApplications((prev) => {
        const exists = prev.some((a) => a.id === res.application.id);
        return exists
          ? prev.map((a) => (a.id === res.application.id ? res.application : a))
          : [res.application, ...prev];
      });
      setFeedback('Added to your application tracker.');
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateApplication = async (appId, patch) => {
    setFeedback('');
    try {
      const res = await apiRequest(`/api/workspace/applications/${appId}`, {
        method: 'PATCH',
        body: patch,
      });
      setApplications((prev) =>
        prev.map((a) => (a.id === appId ? res.application : a))
      );
      setFeedback('Application updated.');
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteApplication = async (appId) => {
    try {
      await apiRequest(`/api/workspace/applications/${appId}`, { method: 'DELETE' });
      setApplications((prev) => prev.filter((a) => a.id !== appId));
    } catch (err) {
      setError(err.message);
    }
  };

  if (!user) {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <h2 className="font-display text-xl font-bold text-[#1D2B27]">
          Sign in to manage saved roles & applications
        </h2>
        <p className="text-sm text-[#53645F]">
          Bookmark opportunities, monitor upcoming deadlines, and keep private notes on your application pipeline.
        </p>
        <Link
          to="/auth"
          state={{ from: '/applications' }}
          className="inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg"
        >
          Sign In or Register
        </Link>
      </div>
    );
  }

  if (loading) {
    return <div className="h-64 bg-white border border-[#DCEAE5] rounded-2xl animate-pulse" />;
  }

  const upcomingDeadlines = saved
    .map((s) => s.opportunity)
    .filter((o) => o?.applicationDeadline && new Date(o.applicationDeadline) >= new Date())
    .sort((a, b) => new Date(a.applicationDeadline) - new Date(b.applicationDeadline));

  return (
    <div className="space-y-8">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
          Saved Opportunities & Applications
        </h2>
        <p className="text-sm text-[#53645F] mt-1">
          Track deadlines, update interview stages, and maintain private preparation notes.
        </p>
      </div>

      {error && (
        <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-4 text-xs text-[#B42318]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-4 text-xs font-medium text-[#1B7A6D]">
          {feedback}
        </div>
      )}

      {/* Upcoming Deadlines for Saved Items */}
      {upcomingDeadlines.length > 0 && (
        <section className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#1B7A6D]" />
            <h3 className="font-display text-sm font-semibold text-[#1D2B27]">
              Upcoming Deadlines for Saved Opportunities
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingDeadlines.map((opp) => {
              const left = daysUntil(opp.applicationDeadline);
              return (
                <Link
                  key={opp.id}
                  to={`/opportunities/${opp.slug}`}
                  className="bg-white border border-[#DCEAE5] rounded-lg p-3.5 hover:border-[#35B6A4] transition-colors"
                >
                  <div className="text-xs font-medium text-[#1B7A6D] truncate">
                    {opp.company?.name}
                  </div>
                  <div className="text-sm font-semibold text-[#1D2B27] truncate mt-0.5">
                    {opp.title}
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#53645F] mt-1">
                    {formatDate(opp.applicationDeadline)} ({left}d remaining)
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Application Pipeline */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
            Tracked Applications ({applications.length})
          </h3>
          <Link to="/explore" className="text-xs font-medium text-[#1B7A6D] hover:underline">
            + Find more opportunities
          </Link>
        </div>

        {applications.length === 0 ? (
          <div className="bg-white border border-[#DCEAE5] rounded-xl p-6 text-sm text-[#53645F]">
            You are not tracking any applications yet. Open any opportunity or track one from your saved list below.
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <ApplicationRow
                key={app.id}
                application={app}
                onSave={handleUpdateApplication}
                onDelete={handleDeleteApplication}
              />
            ))}
          </div>
        )}
      </section>

      {/* Saved Opportunities */}
      <section className="space-y-4">
        <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
          Saved Opportunities ({saved.length})
        </h3>

        {saved.length === 0 ? (
          <div className="bg-white border border-[#DCEAE5] rounded-xl p-6 text-sm text-[#53645F]">
            No saved opportunities yet. Bookmark opportunities while exploring to keep them handy.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {saved.map(({ opportunity }) => {
              const alreadyTracked = applications.some(
                (a) => a.opportunityId === opportunity.id
              );
              return (
                <div
                  key={opportunity.id}
                  className="bg-white border border-[#DCEAE5] rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="text-xs font-medium text-[#1B7A6D]">
                      {opportunity.company?.name}
                    </div>
                    <Link
                      to={`/opportunities/${opportunity.slug}`}
                      className="font-display text-base font-semibold text-[#1D2B27] hover:text-[#1B7A6D] mt-0.5 block"
                    >
                      {opportunity.title}
                    </Link>
                    <div className="mt-1 text-xs text-[#53645F]">
                      {formatOpportunityType(opportunity.opportunityType)} · {opportunity.location} · {formatWorkMode(opportunity.workMode)}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EDF4F1] flex items-center justify-between gap-2">
                    <span className="text-xs font-mono tabular-nums text-[#53645F]">
                      {opportunity.applicationDeadline
                        ? `Due ${formatDate(opportunity.applicationDeadline)}`
                        : 'Rolling deadline'}
                    </span>

                    <div className="flex items-center gap-2">
                      {!alreadyTracked && (
                        <button
                          type="button"
                          onClick={() => handleStartTracking(opportunity.id)}
                          className="px-3 py-1.5 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
                        >
                          Track Application
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleUnsave(opportunity.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#53645F] border border-[#DCEAE5] rounded-lg hover:bg-[#F7FAF9] cursor-pointer"
                      >
                        <BookmarkMinus className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function ApplicationRow({ application, onSave, onDelete }) {
  const [status, setStatus] = useState(application.status);
  const [appliedDate, setAppliedDate] = useState(
    application.appliedDate ? new Date(application.appliedDate).toISOString().slice(0, 10) : ''
  );
  const [notes, setNotes] = useState(application.notes || '');

  return (
    <div className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-xs font-medium text-[#1B7A6D]">
            {application.opportunity?.company?.name}
          </div>
          <Link
            to={`/opportunities/${application.opportunity?.slug}`}
            className="font-display text-base font-semibold text-[#1D2B27] hover:text-[#1B7A6D]"
          >
            {application.opportunity?.title}
          </Link>
        </div>

        <button
          type="button"
          onClick={() => onDelete(application.id)}
          className="inline-flex items-center gap-1 text-xs text-[#53645F] hover:text-[#B42318] self-start cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-[#53645F] mb-1">Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
          >
            <option value="PLANNED">Planned</option>
            <option value="APPLIED">Applied</option>
            <option value="ONLINE_ASSESSMENT">Online Assessment</option>
            <option value="INTERVIEWING">Interviewing</option>
            <option value="OFFERED">Offered</option>
            <option value="REJECTED">Rejected</option>
            <option value="WITHDRAWN">Withdrawn</option>
          </select>
        </div>

        <div className="md:col-span-3">
          <label className="block text-xs font-medium text-[#53645F] mb-1">Applied Date</label>
          <input
            type="date"
            value={appliedDate}
            onChange={(e) => setAppliedDate(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono tabular-nums bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-[#53645F] mb-1">Personal Notes</label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Interview dates, recruiter notes..."
            className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="button"
            onClick={() =>
              onSave(application.id, {
                status,
                appliedDate: appliedDate || null,
                notes,
              })
            }
            className="w-full py-2 px-3 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}
