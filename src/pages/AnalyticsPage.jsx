import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, formatOpportunityType } from '../services/api.js';
import DataChart from '../components/DataChart.jsx';

export default function AnalyticsPage() {
  const [data, setData] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/api/analytics')
      .then((res) => {
        setData(res);
        if (res.analyticsRecords?.length > 0) {
          setSelectedId(res.analyticsRecords[0].id);
        }
      })
      .catch((err) => setError(err.message || 'Unable to load analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="h-64 bg-white border border-[#DCEAE5] rounded-2xl animate-pulse" />;
  }

  if (error) {
    return (
      <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-5 text-sm text-[#B42318]">
        {error}
      </div>
    );
  }

  const records = data?.analyticsRecords || [];
  const activeRecord = records.find((r) => r.id === selectedId) || records[0] || null;
  const summary = data?.datasetSummary || {};

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
          Selection Intelligence & Aggregate Analytics
        </h2>
        <p className="text-sm text-[#53645F] max-w-3xl leading-relaxed">
          Explore aggregate statistics derived from publicly documented selected candidates. Individual candidate profiles are never displayed, and selection probabilities are never calculated when total applicant counts are undisclosed.
        </p>
      </div>

      {/* Transparency Banner */}
      <section className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#1D2B27]">
        <div>
          <div className="font-semibold">Illustrative Sample Data Notice</div>
          <p className="text-[#53645F] mt-1 leading-relaxed">
            Seeded cohorts are clearly labelled as illustrative sample data and do not represent official corporate hiring statistics.
          </p>
        </div>
        <div>
          <div className="font-semibold">Documented Selects vs. Applicant Pool</div>
          <p className="text-[#53645F] mt-1 leading-relaxed">
            Statistics reflect publicly documented selected candidates only. Missing attributes are reported as unavailable rather than zero.
          </p>
        </div>
        <div>
          <div className="font-semibold">Stored Dataset Coverage</div>
          <p className="text-[#53645F] mt-1 font-mono tabular-nums">
            {summary.opportunitiesWithAggregateIntelligence ?? 0} of {summary.totalPublishedOpportunities ?? 0} published roles currently have aggregate cohort data.
          </p>
        </div>
      </section>

      {/* Opportunity Selector */}
      {records.length > 0 && (
        <section className="space-y-6">
          <div className="bg-white border border-[#DCEAE5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <label htmlFor="analytics-role-select" className="block text-xs font-medium text-[#53645F] mb-1">
                Select Opportunity Cohort
              </label>
              <select
                id="analytics-role-select"
                value={activeRecord?.id || ''}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full sm:w-96 px-3.5 py-2 text-sm font-medium bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
              >
                {records.map((rec) => (
                  <option key={rec.id} value={rec.id}>
                    {rec.opportunity?.title} ({rec.sampleSize ?? 'N/A'} documented)
                  </option>
                ))}
              </select>
            </div>

            {activeRecord?.opportunity && (
              <Link
                to={`/opportunities/${activeRecord.opportunity.slug}`}
                className="px-4 py-2 text-xs font-medium text-[#1B7A6D] bg-[#E8F7F3] hover:bg-[#A9E5DA]/60 rounded-lg whitespace-nowrap self-start sm:self-end"
              >
                Open Opportunity Details →
              </Link>
            )}
          </div>

          {activeRecord && (
            <div className="space-y-6">
              {/* Metadata Strip */}
              <div className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-[#1B7A6D]">
                      {activeRecord.opportunity?.company?.name} · {formatOpportunityType(activeRecord.opportunity?.opportunityType)}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#1D2B27] mt-0.5">
                      {activeRecord.opportunity?.title}
                    </h3>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-[#1D2B27] bg-[#F7FAF9] border border-[#E1ECE8] rounded-lg px-3 py-2">
                    Sample Size: <strong>{activeRecord.sampleSize ?? 'Undisclosed'}</strong> · Period: {activeRecord.reportingPeriod}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#EDF4F1] text-xs text-[#53645F]">
                  <div>
                    <span className="font-semibold text-[#1D2B27]">Source Coverage: </span>
                    {activeRecord.sourceCoverageNote}
                  </div>
                  <div>
                    <span className="font-semibold text-[#1D2B27]">Known Limitations: </span>
                    {activeRecord.dataLimitationsNote}
                  </div>
                </div>
              </div>

              {/* Aggregate Charts Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <DataChart
                  title="Academic Year Breakdown"
                  subtitle="Cohort standing of documented selected candidates"
                  items={activeRecord.academicYearBreakdown}
                />
                <DataChart
                  title="Degree & Branch Distribution"
                  subtitle="Reported academic programs"
                  items={activeRecord.degreeBranchBreakdown}
                />
                <DataChart
                  title="Institution Categories"
                  subtitle="Grouped university types (no individual candidate profiles)"
                  items={activeRecord.collegeBreakdown}
                />
                <DataChart
                  title="Graduation Year Cohorts"
                  items={activeRecord.graduationYearBreakdown}
                />
                <DataChart
                  title="CGPA Distribution"
                  subtitle="Only shown where documented in cohort records"
                  items={activeRecord.cgpaDistribution}
                  unavailableMessage="CGPA distribution is unavailable in public sources for this cohort and is not estimated."
                />
                <DataChart
                  title="Technical Skills Observed"
                  items={activeRecord.topSkillsBreakdown}
                />
                <DataChart
                  title="Prior Internships, Research & Hackathons"
                  items={activeRecord.experienceBreakdown}
                />
                <DataChart
                  title="Historical Trend (Documented Cohort Volume)"
                  subtitle="Counts reflect documented entries per cycle, not total hires"
                  items={activeRecord.historicalTrend}
                  unit="entries"
                />
              </div>

              {/* Competitive Programming Ratings Summary */}
              <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
                <h3 className="font-display text-sm font-semibold text-[#1D2B27]">
                  Competitive Programming Ratings Summary
                </h3>
                {activeRecord.cpRatingsSummary ? (
                  <div className="mt-2 text-xs text-[#53645F] space-y-1">
                    <div>
                      <span className="font-medium text-[#1D2B27]">Documented Profiles: </span>
                      <span className="font-mono tabular-nums">{activeRecord.cpRatingsSummary.documentedCount}</span> ·{' '}
                      <span className="font-medium text-[#1D2B27]">Observed Median Range: </span>
                      <span className="font-mono tabular-nums">{activeRecord.cpRatingsSummary.medianRange}</span>
                    </div>
                    <p>{activeRecord.cpRatingsSummary.note}</p>
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-[#53645F]">
                    Competitive programming rating data is unavailable in public sources for this cohort. Absence of rating data does not imply candidates lacked algorithmic preparation.
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Cross-Catalog Skill Demand + Roles Without Analytics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DataChart
          title="Most Frequently Listed Skills Across Published Roles"
          subtitle="Derived directly from stored opportunity requirements"
          items={summary.skillDemandAcrossStoredRoles}
          unit="roles"
        />

        <div className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-[#1D2B27]">
            Opportunities Without Historical Cohort Analytics
          </h3>
          <p className="text-xs text-[#53645F]">
            For these roles, documented selection data is currently unavailable in stored records.
          </p>
          {data?.opportunitiesWithoutAnalytics?.length > 0 ? (
            <ul className="divide-y divide-[#EDF4F1]">
              {data.opportunitiesWithoutAnalytics.map((opp) => (
                <li key={opp.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <Link
                      to={`/opportunities/${opp.slug}`}
                      className="font-medium text-[#1D2B27] hover:text-[#1B7A6D] truncate block"
                    >
                      {opp.title}
                    </Link>
                    <div className="text-[#53645F] truncate">
                      {[opp.companyName, opp.location].filter(Boolean).join(' · ')}
                    </div>
                  </div>
                  <span className="text-[#53645F] shrink-0">Data unavailable</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#53645F]">All published opportunities currently have cohort records.</p>
          )}
        </div>
      </div>
    </div>
  );
}
