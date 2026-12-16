import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  ExternalLink,
  Flag,
  GitCompare,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiRequest,
  formatAppStatus,
  formatDate,
  formatOpportunityType,
  formatWorkMode,
} from '../services/api.js';
import DataChart from '../components/DataChart.jsx';

export default function OpportunityDetailPage() {
  const { idOrSlug } = useParams();
  const { user, refreshUnreadCount } = useAuth();
  const navigate = useNavigate();

  const [opportunity, setOpportunity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [appStatus, setAppStatus] = useState('APPLIED');
  const [appNotes, setAppNotes] = useState('');
  const [appSaving, setAppSaving] = useState(false);
  const [appFeedback, setAppFeedback] = useState('');

  const [showReportForm, setShowReportForm] = useState(false);
  const [reportForm, setReportForm] = useState({ reportType: 'INACCURACY', description: '' });
  const [reportFeedback, setReportFeedback] = useState('');

  const loadDetail = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/api/opportunities/${idOrSlug}`);
      setOpportunity(data.opportunity);
      if (data.opportunity?.userApplication) {
        setAppStatus(data.opportunity.userApplication.status);
        setAppNotes(data.opportunity.userApplication.notes || '');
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

  const handleToggleSave = async () => {
    if (!user) {
      navigate('/auth', { state: { from: `/opportunities/${idOrSlug}` } });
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
      navigate('/auth', { state: { from: `/opportunities/${idOrSlug}` } });
      return;
    }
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
      setOpportunity((prev) => ({ ...prev, userApplication: res.application }));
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
  const provenance = opportunity.provenance || null;
  const fieldProv = provenance?.fields || {};

  const getFieldMetaText = (fieldKey, hasValue) => {
    const code = fieldProv[fieldKey];
    if (!hasValue || code === 'UNAVAILABLE') return 'Unavailable in current sources';
    if (code === 'SAMPLE_DATA' || opportunity.isSampleData) return 'Sample data (illustrative)';
    if (code === 'AI_RESEARCHED') return 'Documented in source';
    if (code === 'ADMIN_CORRECTED') return 'Reviewed by administrator';
    if (code === 'USER_PROVIDED_UNCONFIRMED') return 'User-provided (unconfirmed in AI research)';
    return 'Provided in listing';
  };

  const renderFieldProvenanceLine = (fieldKey, hasValue) => {
    const code = fieldProv[fieldKey];
    const text = getFieldMetaText(fieldKey, hasValue);
    const isUnconfirmed = code === 'USER_PROVIDED_UNCONFIRMED';
    return (
      <div
        className={`mt-0.5 text-[11px] ${
          isUnconfirmed ? 'text-[#B45309]' : 'text-[#53645F]'
        }`}
      >
        {text}
      </div>
    );
  };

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
              <span aria-hidden="true">·</span>
              <span>{opportunity.location}, {opportunity.country}</span>
              <span aria-hidden="true">·</span>
              <span>{formatWorkMode(opportunity.workMode)}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#1B7A6D]">
                {opportunity.isSampleData
                  ? 'Sample Data (Illustrative)'
                  : provenance?.label || 'User-Provided Listing'}
              </span>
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
              <span>
                {provenance && !provenance.hasSpecificOpportunityUrl
                  ? 'Company Careers Portal'
                  : 'Official Opportunity Page'}
              </span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-[#EDF4F1] text-sm">
          <div>
            <div className="text-xs text-[#53645F]">Compensation</div>
            <div className="mt-1 font-medium text-[#1D2B27]">
              {opportunity.compensationText || 'Unavailable in current sources'}
            </div>
            {renderFieldProvenanceLine('compensationText', Boolean(opportunity.compensationText))}
          </div>
          <div>
            <div className="text-xs text-[#53645F]">Duration</div>
            <div className="mt-1 font-medium text-[#1D2B27]">
              {opportunity.durationText || 'Unavailable in current sources'}
            </div>
            {renderFieldProvenanceLine('durationText', Boolean(opportunity.durationText))}
          </div>
          <div>
            <div className="text-xs text-[#53645F]">Application Deadline</div>
            <div className="mt-1 font-mono tabular-nums font-medium text-[#1D2B27]">
              {opportunity.applicationDeadline
                ? formatDate(opportunity.applicationDeadline)
                : 'Unavailable in current sources'}
            </div>
            {renderFieldProvenanceLine('applicationDeadline', Boolean(opportunity.applicationDeadline))}
          </div>
        </div>

        {!opportunity.isSampleData && provenance && !provenance.hasSpecificOpportunityUrl && (
          <p className="text-xs text-[#53645F] bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg px-3.5 py-2.5">
            Source Scope Note: The linked URL points to the company&apos;s general website or careers portal rather than a vacancy-specific posting page. Check the official careers portal directly for open dates and regional rules.
          </p>
        )}
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 columns: Role Overview, Eligibility & Provenance, Stages, Aggregate Analytics */}
        <div className="lg:col-span-2 space-y-6">
          <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-3">
            <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
              Role Overview
            </h3>
            <p className="text-sm text-[#53645F] leading-relaxed whitespace-pre-line">
              {opportunity.description}
            </p>
            {opportunity.company?.description && (
              <p className="text-xs text-[#53645F] pt-2 border-t border-[#EDF4F1]">
                <strong className="text-[#1D2B27]">About {opportunity.company.name}: </strong>
                {opportunity.company.description}
              </p>
            )}
          </section>

          <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-4">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                Eligibility &amp; Required Skills
              </h3>
              <p className="text-xs text-[#53645F]">
                Each criterion indicates its origin (source-documented, user-provided, or sample data) — strictly separate from your personalized alignment.
              </p>
            </div>

            {!opportunity.isSampleData && provenance?.inconsistencies?.length > 0 && (
              <div className="text-xs text-[#53645F] bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg px-3.5 py-2.5">
                Transparency Notice: Some manually entered fields below could not be confirmed by automated source research and are marked as user-provided (unconfirmed). Unavailable criteria are not assumed.
              </div>
            )}

            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-[#53645F]">Academic Years</dt>
                <dd className="mt-1 font-medium text-[#1D2B27]">
                  {eligibility.allowedAcademicYears?.length
                    ? eligibility.allowedAcademicYears.join(', ')
                    : 'Unavailable in current sources'}
                </dd>
                {renderFieldProvenanceLine(
                  'academicYears',
                  Boolean(eligibility.allowedAcademicYears?.length)
                )}
              </div>
              <div>
                <dt className="text-xs text-[#53645F]">Graduation Years</dt>
                <dd className="mt-1 font-mono tabular-nums font-medium text-[#1D2B27]">
                  {eligibility.allowedGraduationYears?.length
                    ? eligibility.allowedGraduationYears.join(', ')
                    : 'Unavailable in current sources'}
                </dd>
                {renderFieldProvenanceLine(
                  'graduationYears',
                  Boolean(eligibility.allowedGraduationYears?.length)
                )}
              </div>
              <div>
                <dt className="text-xs text-[#53645F]">Eligible Degrees</dt>
                <dd className="mt-1 font-medium text-[#1D2B27]">
                  {eligibility.allowedDegrees?.length
                    ? eligibility.allowedDegrees.join(', ')
                    : 'Unavailable in current sources'}
                </dd>
                {renderFieldProvenanceLine('degrees', Boolean(eligibility.allowedDegrees?.length))}
              </div>
              <div>
                <dt className="text-xs text-[#53645F]">Eligible Branches</dt>
                <dd className="mt-1 font-medium text-[#1D2B27]">
                  {eligibility.allowedBranches?.length
                    ? eligibility.allowedBranches.join(', ')
                    : 'Unavailable in current sources'}
                </dd>
                {renderFieldProvenanceLine('branches', Boolean(eligibility.allowedBranches?.length))}
              </div>
              <div>
                <dt className="text-xs text-[#53645F]">Minimum CGPA Cutoff</dt>
                <dd className="mt-1 font-mono tabular-nums font-medium text-[#1D2B27]">
                  {eligibility.minCgpa !== null && eligibility.minCgpa !== undefined
                    ? `${eligibility.minCgpa} / ${eligibility.cgpaScale || '10.0'}`
                    : 'Unavailable in current sources'}
                </dd>
                {renderFieldProvenanceLine(
                  'minCgpa',
                  eligibility.minCgpa !== null && eligibility.minCgpa !== undefined
                )}
              </div>
              <div>
                <dt className="text-xs text-[#53645F]">Required Technical Skills</dt>
                <dd className="mt-1 font-medium text-[#1D2B27]">
                  {opportunity.requiredSkills?.length
                    ? opportunity.requiredSkills.map((s) => s.name).join(', ')
                    : 'Unavailable in current sources'}
                </dd>
                {renderFieldProvenanceLine(
                  'requiredSkills',
                  Boolean(opportunity.requiredSkills?.length)
                )}
              </div>
            </dl>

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
          </section>

          {opportunity.recruitmentStages?.length > 0 && (
            <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                Documented Recruitment Stages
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

          {/* Historical Aggregate Selection Intelligence */}
          <section className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                  Historical Selection Intelligence (Aggregate)
                </h3>
                <p className="text-xs text-[#53645F]">
                  Publicly documented selected candidates only — never individual profiles or fabricated probabilities.
                </p>
              </div>
              <Link
                to="/analytics"
                className="text-xs font-medium text-[#1B7A6D] hover:underline whitespace-nowrap"
              >
                Full Intelligence Explorer
              </Link>
            </div>

            {analyticsRecord ? (
              <div className="space-y-4">
                <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg p-4 text-xs text-[#1D2B27] space-y-1">
                  <div className="font-semibold">
                    {analyticsRecord.isSampleData ? 'Illustrative Sample Dataset · ' : ''}
                    Reporting Period: {analyticsRecord.reportingPeriod} · Documented Sample Size: {analyticsRecord.sampleSize ?? 'Not disclosed'}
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
            ) : (
              <p className="text-sm text-[#53645F] bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg p-4">
                Historical aggregate selection intelligence is currently unavailable for this opportunity in documented sources.
              </p>
            )}

            {opportunity.researchSources?.length > 0 && (
              <div className="pt-3 border-t border-[#EDF4F1] space-y-2 text-xs">
                <div className="font-semibold text-[#1D2B27]">Referenced Sources</div>
                <ul className="space-y-1.5 text-[#53645F]">
                  {opportunity.researchSources.map((src) => (
                    <li key={src.id}>
                      <span className="font-medium text-[#1D2B27]">{src.title}</span>
                      {' · '}
                      <span>{src.isSampleData ? 'Sample reference' : src.sourceType.replace(/_/g, ' ')}</span>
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
        </div>

        {/* Right Column: Personalized Alignment + Application Tracker + Report */}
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
    </div>
  );
}
