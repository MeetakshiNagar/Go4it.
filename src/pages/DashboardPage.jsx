import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Compass, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiRequest,
  daysUntil,
  formatAppStatus,
  formatDate,
  formatOpportunityType,
} from '../services/api.js';
import OpportunityCard from '../components/OpportunityCard.jsx';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest('/api/opportunities/dashboard');
      setData(res);
    } catch (err) {
      setError(err.message || 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, [user?.id]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-32 bg-white border border-[#DCEAE5] rounded-2xl animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-white border border-[#DCEAE5] rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-xl p-6 text-sm text-[#B42318]">
        {error}
      </div>
    );
  }

  const stats = data?.stats || {};

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="bg-white border border-[#DCEAE5] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="text-xs font-medium text-[#1B7A6D]">
            Go4it · Glimpse. Grasp. Grow.
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
            {user ? `Welcome back, ${user.name}` : 'Discover global opportunities with transparent eligibility'}
          </h2>
          <p className="text-sm text-[#53645F] leading-relaxed">
            Explore internships and graduate roles across India and worldwide, review aggregate selection intelligence from documented sources, and check how your academic background aligns.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            to="/analysis"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>{user ? 'Update Career Analysis' : 'Analyze My Fit'}</span>
          </Link>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1D2B27] bg-[#E8F7F3] hover:bg-[#A9E5DA]/60 rounded-lg transition-colors whitespace-nowrap"
          >
            <Compass className="w-4 h-4 text-[#1B7A6D]" />
            <span>Browse All Roles</span>
          </Link>
        </div>
      </section>

      {/* Summary KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
          <div className="text-xs text-[#53645F]">Published Opportunities</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1D2B27]">
            {stats.publishedOpportunities ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#53645F]">
            {stats.indiaOpportunities ?? 0} India · {stats.internationalOpportunities ?? 0} International
          </div>
        </div>

        <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
          <div className="text-xs text-[#53645F]">Selection Intelligence</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1D2B27]">
            {stats.analyticsBackedOpportunities ?? 0}
          </div>
          <div className="mt-1 text-xs text-[#53645F]">Roles with aggregate cohort data</div>
        </div>

        <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
          <div className="text-xs text-[#53645F]">Saved Roles</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1D2B27]">
            {user ? stats.savedCount ?? 0 : '—'}
          </div>
          <div className="mt-1 text-xs text-[#53645F]">
            {user ? 'Bookmarked in your workspace' : 'Sign in to save roles'}
          </div>
        </div>

        <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
          <div className="text-xs text-[#53645F]">Active Applications</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-semibold text-[#1D2B27]">
            {user ? stats.activeApplicationsCount ?? 0 : '—'}
          </div>
          <div className="mt-1 text-xs text-[#53645F]">
            {user ? 'Tracked in pipeline' : 'Sign in to track status'}
          </div>
        </div>
      </section>

      {/* Recommended Opportunities + Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                {user && data?.recommended?.length > 0
                  ? 'Strong Match Opportunities for You'
                  : 'Recently Added Opportunities'}
              </h3>
              <p className="text-xs text-[#53645F]">
                {user && data?.recommended?.length > 0
                  ? 'Aligned with your academic year, degree, skills, and preferences.'
                  : 'Latest illustrative sample roles added to the catalog.'}
              </p>
            </div>
            <Link
              to="/explore"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1B7A6D] hover:underline whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {user && !data?.profileComplete && (
            <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-xs sm:text-sm text-[#1D2B27]">
                Complete your academic profile and skills to see personalized <strong>Strong Match</strong> recommendations here.
              </div>
              <Link
                to="/analysis"
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg whitespace-nowrap shrink-0"
              >
                Complete Profile
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(user && data?.recommended?.length > 0
              ? data.recommended
              : data?.recentlyAdded || []
            ).map((opp) => (
              <OpportunityCard
                key={opp.id}
                opportunity={{
                  ...opp,
                  alignmentResult: opp.alignment?.result || opp.alignmentResult,
                }}
              />
            ))}
          </div>
        </section>

        {/* Upcoming Deadlines & Career Insights */}
        <aside className="space-y-6">
          <div className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                Upcoming Deadlines
              </h3>
              <Calendar className="w-4 h-4 text-[#1B7A6D]" />
            </div>

            {data?.upcomingDeadlines?.length > 0 ? (
              <ul className="divide-y divide-[#EDF4F1]">
                {data.upcomingDeadlines.map((item) => {
                  const left = daysUntil(item.applicationDeadline);
                  return (
                    <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        to={`/opportunities/${item.slug}`}
                        className="block group"
                      >
                        <div className="text-sm font-medium text-[#1D2B27] group-hover:text-[#1B7A6D] transition-colors line-clamp-1">
                          {item.title}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-xs text-[#53645F]">
                          <span className="truncate">{item.company?.name}</span>
                          <span className="font-mono tabular-nums font-medium text-[#1B7A6D] shrink-0">
                            {formatDate(item.applicationDeadline, { utcDateOnly: true })}
                            {left !== null ? ` · ${left}d` : ''}
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-xs text-[#53645F]">No upcoming fixed deadlines listed.</p>
            )}
          </div>

          <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-5 space-y-2.5">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Selection Intelligence Note
            </h3>
            <p className="text-xs text-[#53645F] leading-relaxed">
              Go4it separates official eligibility requirements from historical cohort data. Seeded listings and analytics are clearly marked as illustrative sample data and never fabricate selection probabilities.
            </p>
            <Link
              to="/analytics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B7A6D] hover:underline pt-1"
            >
              <span>Explore Aggregate Intelligence</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      {/* Saved Opportunities & Recent Application Activity */}
      {user && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                Saved Opportunities
              </h3>
              <Link to="/applications" className="text-xs font-medium text-[#1B7A6D] hover:underline">
                Manage saved
              </Link>
            </div>
            {data?.savedOpportunities?.length > 0 ? (
              <ul className="divide-y divide-[#EDF4F1]">
                {data.savedOpportunities.map((opp) => (
                  <li key={opp.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/opportunities/${opp.slug}`}
                        className="text-sm font-medium text-[#1D2B27] hover:text-[#1B7A6D] truncate block"
                      >
                        {opp.title}
                      </Link>
                      <div className="text-xs text-[#53645F] truncate">
                        {opp.company?.name} · {formatOpportunityType(opp.opportunityType)}
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#53645F] shrink-0">
                      {opp.applicationDeadline
                        ? formatDate(opp.applicationDeadline, { utcDateOnly: true })
                        : 'Rolling'}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#53645F]">
                You have not saved any opportunities yet. Bookmark roles in Explore to track deadlines here.
              </p>
            )}
          </section>

          <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                Application Activity
              </h3>
              <Link to="/applications" className="text-xs font-medium text-[#1B7A6D] hover:underline">
                Open tracker
              </Link>
            </div>
            {data?.recentApplications?.length > 0 ? (
              <ul className="divide-y divide-[#EDF4F1]">
                {data.recentApplications.map((app) => (
                  <li key={app.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        to={`/opportunities/${app.opportunity?.slug}`}
                        className="text-sm font-medium text-[#1D2B27] hover:text-[#1B7A6D] truncate block"
                      >
                        {app.opportunity?.title}
                      </Link>
                      <div className="text-xs text-[#53645F] truncate">
                        {app.opportunity?.company?.name} · Updated {formatDate(app.updatedAt)}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#1B7A6D] shrink-0">
                      {formatAppStatus(app.status)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[#53645F]">
                No tracked applications yet. Start tracking an application from any opportunity detail page.
              </p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
