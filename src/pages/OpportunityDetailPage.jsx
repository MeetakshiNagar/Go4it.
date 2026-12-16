import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bell,
  Bookmark,
  CheckCircle2,
  Compass,
  ExternalLink,
  Flag,
  GitCompare,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiRequest,
  daysUntil,
  formatAppStatus,
  formatDate,
  formatOpportunityType,
  formatWorkMode,
} from '../services/api.js';
import DataChart from '../components/DataChart.jsx';
import ReminderControl from '../components/ReminderControl.jsx';
import SignInPromptModal from '../components/SignInPromptModal.jsx';

export default function OpportunityDetailPage() {
  const { idOrSlug } = useParams();
  const { user, refreshUnreadCount } = useAuth();

  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [appStatus, setAppStatus] = useState('PLANNED');
  const [appNotes, setAppNotes] = useState('');
  const [appSaving, setAppSaving] = useState(false);
  const [appFeedback, setAppFeedback] = useState('');
  const [appliedEncouragement, setAppliedEncouragement] = useState(false);

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({ reportType: 'INACCURACY', description: '' });
  const [reportFeedback, setReportFeedback] = useState('');

  const [authPrompt, setAuthPrompt] = useState({ open: false, action: '' });

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    setAppliedEncouragement(false);
    setAppFeedback('');
    try {
      const data = await apiRequest(`/api/opportunities/${idOrSlug}`);
      setOpportunity(data.opportunity);
      if (data.opportunity?.userApplication) {
        setAppStatus(data.opportunity.userApplication.status);
        setAppNotes(data.opportunity.userApplication.notes || '');
      } else {
        setAppStatus('PLANNED');
        setAppNotes('');
      }
    } catch (err) {
      setError(err.message || 'Opportunity not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [idOrSlug, user?.id]);

  const openSignInPrompt = (action) => {
    setAuthPrompt({
      open: true,
      action: action || 'save opportunities, track applications, and set deadline reminders',
    });
  };

  const handleToggleSave = async () => {
    if (!user) {
      openSignInPrompt('save this opportunity to your workspace');
      return;
    }
    try {
      if (opportunity.isSaved) {
        await apiRequest(`/api/workspace/saved/${opportunity.id}`, { method: 'DELETE' });
      } else {
        await apiRequest(`/api/workspace/saved/${opportunity.id}`, { method: 'POST' });
      }
      setOpportunity((prev) => ({ ...prev, isSaved: !prev.isSaved }));
      await refreshUnreadCount();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTrackApplication = async (e) => {
    e.preventDefault();
    if (!user) {
      openSignInPrompt('track your application status and notes');
      return;
    }
    const previousStatus = opportunity?.userApplication?.status || null;
    setAppSaving(true);
    setAppFeedback('');
    try {
      const res = await apiRequest('/api/workspace/applications', {
        method: 'POST',
        body: {
          opportunityId: opportunity.id,
          status: appStatus,
          notes: appNotes,
        },
      });
      const nextStatus = res.application?.status;
      setOpportunity((prev) => ({
        ...prev,
        userApplication: res.application,
        userReminder: res.application?.reminder ?? prev.userReminder,
      }));
      setAppliedEncouragement(nextStatus === 'APPLIED' && previousStatus !== 'APPLIED');
      setAppFeedback(`Tracked as ${formatAppStatus(res.application.status)}.`);
      await refreshUnreadCount();
    } catch (err) {
      setAppFeedback(err.message);
    } finally {
      setAppSaving(false);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    setReportFeedback('');
    try {
      await apiRequest(`/api/opportunities/${opportunity.id}/report`, {
        method: 'POST',
        body: reportForm,
      });
      setReportFeedback('Thank you. Your report has been logged for administrator review.');
      setReportForm({ reportType: 'INACCURACY', description: '' });
      setShowReportForm(false);
    } catch (err) {
      setReportFeedback(err.message);
    }
  };

  if (loading) {
    return <div className="h-64 bg-white border border-[#DCEAE5] rounded-2xl animate-pulse" />;
  }

  if (error || !opportunity) {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-3">
        <div className="text-sm text-[#B42318]">{error || 'Opportunity not found.'}</div>
        <Link to="/explore" className="text-xs font-medium text-[#1B7A6D] hover:underline">
          Back to Explore Opportunities
        </Link>
      </div>
    );
  }

  const eligibility = opportunity.eligibility || {};
  const analyticsRecord = opportunity.analytics?.[0] || null;

  const hasCompensation = Boolean(opportunity.compensationText);
  const hasDuration = Boolean(opportunity.durationText);
  const hasDeadline = Boolean(opportunity.applicationDeadline);
  const hasOverviewMetrics = hasCompensation || hasDuration || hasDeadline;
  const daysLeft = daysUntil(opportunity.applicationDeadline);
  const showMissedDeadlineGuidance =
    hasDeadline &&
    daysLeft !== null &&
    daysLeft < 0 &&
    opportunity.userApplication?.status !== 'APPLIED';

  const eligibilityItems = [
    eligibility.allowedAcademicYears?.length
      ? {
          key: 'academicYears',
          label: 'Academic Years',
          value: eligibility.allowedAcademicYears.join(', '),
          mono: false,
        }
      : null,
    eligibility.allowedGraduationYears?.length
      ? {
          key: 'graduationYears',
          label: 'Graduation Years',
          value: eligibility.allowedGraduationYears.join(', '),
          mono: true,
        }
      : null,
    eligibility.allowedDegrees?.length
      ? {
          key: 'degrees',
          label: 'Eligible Degrees',
          value: eligibility.allowedDegrees.join(', '),
          mono: false,
        }
      : null,
    eligibility.allowedBranches?.length
      ? {
          key: 'branches',
          label: 'Eligible Branches',
          value: eligibility.allowedBranches.join(', '),
          mono: false,
        }
      : null,
    eligibility.minCgpa !== null && eligibility.minCgpa !== undefined
      ? {
          key: 'minCgpa',
          label: 'Minimum CGPA Cutoff',
          value: `${eligibility.minCgpa} / ${eligibility.cgpaScale || '10.0'}`,
          mono: true,
        }
      : null,
    opportunity.requiredSkills?.length
      ? {
          key: 'requiredSkills',
          label: 'Required Technical Skills',
          value: opportunity.requiredSkills.map((s) => s.name).join(', '),
          mono: false,
        }
      : null,
  ].filter(Boolean);

  const hasAnyEligibilityDetails =
    eligibilityItems.length > 0 ||
    (opportunity.preferredSkills?.length || 0) > 0 ||
    Boolean(eligibility.additionalNotes);

  return (
    <div className="space-y-8">
      <div>
        <Link
          to="/explore"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1B7A6D] hover:underline"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Explore Opportunities</span>
        </Link>
      </div>

      {/* Header Card */}
      <section className="bg-white border border-[#DCEAE5] rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="text-sm font-medium text-[#1B7A6D]">
              {opportunity.company?.name} · {opportunity.company?.industry}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
              {opportunity.title}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs sm:text-sm text-[#53645F]">
              <span>{formatOpportunityType(opportunity.opportunityType)}</span>
              {(opportunity.location || opportunity.country) && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{[opportunity.location, opportunity.country].filter(Boolean).join(', ')}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>{formatWorkMode(opportunity.workMode)}</span>
              {opportunity.isSampleData && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-[#1B7A6D]">Sample Data (Illustrative)</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleToggleSave}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                opportunity.isSaved
                  ? 'bg-[#E8F7F3] border-[#35B6A4] text-[#1B7A6D]'
                  : 'bg-white border-[#DCEAE5] text-[#1D2B27] hover:border-[#35B6A4]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{opportunity.isSaved ? 'Saved' : 'Save Role'}</span>
            </button>

            <Link
              to={`/compare?ids=${opportunity.id}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-[#DCEAE5] bg-white text-[#1D2B27] hover:border-[#35B6A4] transition-colors"
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>Compare</span>
            </Link>

            <a
              href={opportunity.officialSourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors"
            >
              <span>Official Opportunity Page</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {hasOverviewMetrics && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#EDF4F1] text-sm">
            {hasCompensation && (
              <div>
                <div className="text-xs text-[#53645F]">Compensation</div>
                <div className="mt-1 font-medium text-[#1D2B27]">{opportunity.compensationText}</div>
              </div>
            )}
            {hasDuration && (
              <div>
                <div className="text-xs text-[#53645F]">Duration</div>
                <div className="mt-1 font-medium text-[#1D2B27]">{opportunity.durationText}</div>
              </div>
            )}
            {hasDeadline && (
              <div>
                <div className="text-xs text-[#53645F]">Application Deadline</div>
                <div className="mt-1 font-mono tabular-nums font-medium text-[#1D2B27]">
                  {formatDate(opportunity.applicationDeadline, { utcDateOnly: true })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {showMissedDeadlineGuidance && (
        <section
          role="note"
          className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
        >
          <div className="space-y-1.5">
            <p className="text-sm font-medium text-[#1D2B27] leading-relaxed">
              It&apos;s okay if this one slipped by. There will be other, better opportunities. Keep learning, keep growing, and be ready for the next one.
            </p>
            <p className="text-xs text-[#53645F] leading-relaxed">
              You can set reminders for other opportunities so you don&apos;t miss the next one!
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              to="/explore?sort=deadline"
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Explore Other Opportunities</span>
            </Link>
            <Link
              to={user ? '/applications' : '/auth'}
              state={user ? undefined : { from: '/applications' }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1B7A6D] bg-white border border-[#A9E5DA] hover:border-[#35B6A4] rounded-lg transition-colors"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>{user ? 'Manage Saved & Reminders' : 'Sign In to Set Reminders'}</span>
            </Link>
          </div>
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 columns: Role Overview, Eligibility, Stages, Aggregate Analytics */}
        <div className="lg:col-span-2 space-y-6">
          {(opportunity.description || opportunity.company?.description) && (
            <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                {opportunity.description ? 'Role Overview' : `About ${opportunity.company?.name}`}
              </h3>
              {opportunity.description && (
                <p className="text-sm text-[#53645F] leading-relaxed whitespace-pre-line">
                  {opportunity.description}
                </p>
              )}
              {opportunity.company?.description && (
                <p
                  className={`text-xs text-[#53645F] ${
                    opportunity.description ? 'pt-2 border-t border-[#EDF4F1]' : 'text-sm leading-relaxed'
                  }`}
                >
                  {opportunity.description && (
                    <strong className="text-[#1D2B27]">About {opportunity.company.name}: </strong>
                  )}
                  {opportunity.company.description}
                </p>
              )}
            </section>
          )}

          <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
              Eligibility &amp; Required Skills
            </h3>

            {hasAnyEligibilityDetails ? (
              <>
                {eligibilityItems.length > 0 && (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    {eligibilityItems.map((item) => (
                      <div key={item.key}>
                        <dt className="text-xs text-[#53645F]">{item.label}</dt>
                        <dd
                          className={`mt-1 font-medium text-[#1D2B27] ${
                            item.mono ? 'font-mono tabular-nums' : ''
                          }`}
                        >
                          {item.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}

                {opportunity.preferredSkills?.length > 0 && (
                  <div className="text-sm pt-2 border-t border-[#EDF4F1]">
                    <span className="text-xs text-[#53645F]">Preferred Skills: </span>
                    <span className="font-medium text-[#1D2B27]">
                      {opportunity.preferredSkills.map((s) => s.name).join(', ')}
                    </span>
                  </div>
                )}

                {eligibility.additionalNotes && (
                  <p className="text-xs text-[#53645F] bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg px-3.5 py-2.5">
                    {eligibility.additionalNotes}
                  </p>
                )}
              </>
            ) : (
              <p className="text-sm text-[#53645F]">
                Refer to the official opportunity listing for full eligibility details.
              </p>
            )}
          </section>

          {opportunity.recruitmentStages?.length > 0 && (
            <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                Recruitment Stages
              </h3>
              <ol className="space-y-2.5 text-sm text-[#1D2B27]">
                {opportunity.recruitmentStages.map((stage, idx) => (
                  <li key={stage} className="flex items-start gap-3">
                    <span className="font-mono tabular-nums text-xs font-semibold text-[#1B7A6D] bg-[#E8F7F3] px-2 py-0.5 rounded">
                      0{idx + 1}
                    </span>
                    <span>{stage}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Historical Aggregate Selection Intelligence (shown when available) */}
          {analyticsRecord ? (
            <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                    Historical Selection Intelligence (Aggregate)
                  </h3>
                  <p className="text-xs text-[#53645F]">
                    Aggregate patterns from documented cohorts — never individual profiles or selection probabilities.
                  </p>
                </div>
                <Link
                  to="/analytics"
                  className="text-xs font-medium text-[#1B7A6D] hover:underline whitespace-nowrap"
                >
                  Full Intelligence Explorer
                </Link>
              </div>

              <div className="space-y-4">
                <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg p-4 text-xs text-[#1D2B27] space-y-1">
                  <div className="font-semibold">
                    {analyticsRecord.isSampleData ? 'Illustrative Sample Dataset · ' : ''}
                    Reporting Period: {analyticsRecord.reportingPeriod}
                    {analyticsRecord.sampleSize !== null && analyticsRecord.sampleSize !== undefined
                      ? ` · Sample Size: ${analyticsRecord.sampleSize}`
                      : ''}
                  </div>
                  <p className="text-[#53645F]">{analyticsRecord.sourceCoverageNote}</p>
                  <p className="text-[#53645F]">{analyticsRecord.dataLimitationsNote}</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <DataChart
                    title="Top Skills Among Documented Selects"
                    items={analyticsRecord.topSkillsBreakdown}
                  />
                  <DataChart
                    title="Degree & Branch Distribution"
                    items={analyticsRecord.degreeBranchBreakdown}
                  />
                </div>
              </div>

              {opportunity.researchSources?.length > 0 && (
                <div className="pt-3 border-t border-[#EDF4F1] space-y-2 text-xs">
                  <div className="font-semibold text-[#1D2B27]">Referenced Sources</div>
                  <ul className="space-y-1.5 text-[#53645F]">
                    {opportunity.researchSources.map((src) => (
                      <li key={src.id}>
                        <span className="font-medium text-[#1D2B27]">{src.title}</span>
                        {' · '}
                        <a
                          href={src.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[#1B7A6D] hover:underline break-all"
                        >
                          {src.sourceUrl}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </section>
          ) : (
            opportunity.researchSources?.length > 0 && (
              <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-2 text-xs">
                <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                  Referenced Sources
                </h3>
                <ul className="space-y-1.5 text-[#53645F]">
                  {opportunity.researchSources.map((src) => (
                    <li key={src.id}>
                      <span className="font-medium text-[#1D2B27]">{src.title}</span>
                      {' · '}
                      <a
                        href={src.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#1B7A6D] hover:underline break-all"
                      >
                        {src.sourceUrl}
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            )
          )}
        </div>

        {/* Right Column: Personalized Alignment + Deadline Reminder + Application Tracker + Report */}
        <aside className="space-y-6">
          <section className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                Personalized Alignment
              </h3>
              <Sparkles className="w-4 h-4 text-[#1B7A6D]" />
            </div>

            {user && opportunity.alignment ? (
              <div className="space-y-3">
                <div className="text-lg font-display font-bold text-[#1B7A6D]">
                  {opportunity.alignment.result}
                </div>
                <ul className="space-y-2 text-xs text-[#1D2B27]">
                  {opportunity.alignment.summaryReasons.map((reason, idx) => (
                    <li key={idx} className="leading-relaxed">
                      • {reason}
                    </li>
                  ))}
                </ul>
                <Link
                  to="/analysis"
                  className="inline-block text-xs font-semibold text-[#1B7A6D] hover:underline pt-1"
                >
                  View full breakdown in My Career Analysis
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#53645F] leading-relaxed">
                  {user
                    ? 'Save your academic year, degree, and technical skills in My Career Analysis to evaluate alignment.'
                    : 'Sign in or open My Career Analysis to check whether this role is a Strong Match for your profile.'}
                </p>
                <Link
                  to="/analysis"
                  className="inline-block px-3.5 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg"
                >
                  Open My Career Analysis
                </Link>
              </div>
            )}
          </section>

          <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Deadline Reminder
            </h3>
            <ReminderControl
              opportunity={opportunity}
              reminder={opportunity.userReminder}
              applicationStatus={opportunity.userApplication?.status}
              isGuest={!user}
              onRequireAuth={openSignInPrompt}
              onUpdated={(updatedReminder) =>
                setOpportunity((prev) => ({
                  ...prev,
                  userReminder: updatedReminder,
                }))
              }
            />
          </section>

          <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-4">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Application Tracking
            </h3>
            <form onSubmit={handleTrackApplication} className="space-y-3">
              <div>
                <label htmlFor="app-status" className="block text-xs font-medium text-[#1D2B27] mb-1">
                  Current Status
                </label>
                <select
                  id="app-status"
                  value={appStatus}
                  onChange={(e) => setAppStatus(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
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

              <div>
                <label htmlFor="app-notes" className="block text-xs font-medium text-[#1D2B27] mb-1">
                  Personal Notes
                </label>
                <textarea
                  id="app-notes"
                  rows={3}
                  value={appNotes}
                  onChange={(e) => setAppNotes(e.target.value)}
                  placeholder="Referral contact, assessment date, or prep focus..."
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
                />
              </div>

              <button
                type="submit"
                disabled={appSaving}
                className="w-full py-2 px-4 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors cursor-pointer"
              >
                {appSaving
                  ? 'Saving...'
                  : opportunity.userApplication
                  ? 'Update Application'
                  : 'Track Application'}
              </button>

              {appFeedback && (
                <p className="text-xs text-[#1B7A6D] font-medium">{appFeedback}</p>
              )}

              {appliedEncouragement && (
                <div
                  role="status"
                  className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-3.5 flex items-start gap-2.5"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#1B7A6D] shrink-0 mt-0.5" />
                  <p className="text-xs font-medium text-[#1D2B27] leading-relaxed">
                    Good! We hope for the best. Now relax! You&apos;ve done your part.
                  </p>
                </div>
              )}
            </form>
          </section>

          <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#1D2B27]">
                Data Accuracy Feedback
              </h3>
              <button
                type="button"
                onClick={() => setShowReportForm((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B7A6D] hover:underline cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{showReportForm ? 'Close' : 'Report Issue'}</span>
              </button>
            </div>

            {reportFeedback && (
              <p className="text-xs text-[#1B7A6D]">{reportFeedback}</p>
            )}

            {showReportForm && (
              <form onSubmit={handleReportSubmit} className="space-y-3 pt-2">
                <select
                  value={reportForm.reportType}
                  onChange={(e) => setReportForm({ ...reportForm, reportType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                >
                  <option value="INACCURACY">Eligibility or Detail Inaccuracy</option>
                  <option value="DEADLINE_UPDATE">Deadline Changed</option>
                  <option value="BROKEN_LINK">Broken Source Link</option>
                  <option value="DUPLICATE">Duplicate Listing</option>
                </select>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  value={reportForm.description}
                  onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                  placeholder="Describe what needs correction..."
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
                <button
                  type="submit"
                  className="w-full py-2 px-3 text-xs font-medium text-[#1D2B27] bg-[#E8F7F3] hover:bg-[#A9E5DA]/60 rounded-lg cursor-pointer"
                >
                  Submit Report
                </button>
              </form>
            )}
          </section>
        </aside>
      </div>

      <SignInPromptModal
        isOpen={authPrompt.open}
        onClose={() => setAuthPrompt({ open: false, action: '' })}
        actionDescription={authPrompt.action}
        returnTo={`/opportunities/${idOrSlug}`}
      />
    </div>
  );
}
