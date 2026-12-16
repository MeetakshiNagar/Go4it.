import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest, formatDate, formatOpportunityType, formatWorkMode } from '../services/api.js';

export default function ComparisonPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [options, setOptions] = useState([]);
  const [compared, setCompared] = useState([]);
  const [firstId, setFirstId] = useState('');
  const [secondId, setSecondId] = useState('');
  const [loading, setLoading] = useState(true);

  const idsParam = searchParams.get('ids') || '';

  useEffect(() => {
    const loadComparison = async () => {
      setLoading(true);
      try {
        const res = await apiRequest(`/api/opportunities/compare?ids=${encodeURIComponent(idsParam)}`);
        setOptions(res.options || []);
        setCompared(res.compared || []);

        const parsedIds = idsParam.split(',').filter(Boolean);
        if (parsedIds[0]) {
          setFirstId(parsedIds[0]);
        } else if (res.options?.length >= 1) {
          setFirstId(res.options[0].id);
        }
        if (parsedIds[1]) {
          setSecondId(parsedIds[1]);
        } else if (res.options?.length >= 2) {
          setSecondId(res.options[1].id);
        }
      } finally {
        setLoading(false);
      }
    };
    loadComparison();
  }, [idsParam]);

  // If no ids in query string yet and options loaded, auto-select first two for instant usefulness
  useEffect(() => {
    if (!idsParam && options.length >= 2) {
      setSearchParams({ ids: `${options[0].id},${options[1].id}` }, { replace: true });
    }
  }, [idsParam, options, setSearchParams]);

  const handleApplySelection = (newFirst, newSecond) => {
    setFirstId(newFirst);
    setSecondId(newSecond);
    const nextIds = [newFirst, newSecond].filter(Boolean).join(',');
    if (nextIds) {
      setSearchParams({ ids: nextIds });
    }
  };

  const left = compared[0] || null;
  const right = compared[1] || null;

  const rows = [
    {
      label: 'Company',
      render: (o) => o?.company?.name || '—',
    },
    {
      label: 'Opportunity Type',
      render: (o) => (o ? formatOpportunityType(o.opportunityType) : '—'),
    },
    {
      label: 'Location & Region',
      render: (o) =>
        o ? [o.location, o.country].filter(Boolean).join(', ') || 'Not specified' : '—',
    },
    {
      label: 'Work Mode',
      render: (o) => (o ? formatWorkMode(o.workMode) : '—'),
    },
    {
      label: 'Duration',
      render: (o) => o?.durationText || 'Not specified',
    },
    {
      label: 'Compensation',
      render: (o) => o?.compensationText || 'Not publicly disclosed',
    },
    {
      label: 'Application Deadline',
      render: (o) =>
        o?.applicationDeadline
          ? formatDate(o.applicationDeadline, { utcDateOnly: true })
          : 'Rolling / Not specified',
    },
    {
      label: 'Academic Years',
      render: (o) =>
        o?.eligibility?.allowedAcademicYears?.length
          ? o.eligibility.allowedAcademicYears.join(', ')
          : 'Not specified',
    },
    {
      label: 'Eligible Degrees',
      render: (o) =>
        o?.eligibility?.allowedDegrees?.length
          ? o.eligibility.allowedDegrees.join(', ')
          : 'Not specified',
    },
    {
      label: 'Graduation Years',
      render: (o) =>
        o?.eligibility?.allowedGraduationYears?.length
          ? o.eligibility.allowedGraduationYears.join(', ')
          : 'Not specified',
    },
    {
      label: 'Minimum CGPA',
      render: (o) =>
        o?.eligibility?.minCgpa
          ? `${o.eligibility.minCgpa} / ${o.eligibility.cgpaScale || '10.0'}`
          : 'Not specified',
    },
    {
      label: 'Required Skills',
      render: (o) =>
        o?.requiredSkills?.length ? o.requiredSkills.map((s) => s.name).join(', ') : 'None listed',
    },
    {
      label: 'Preferred Skills',
      render: (o) =>
        o?.preferredSkills?.length ? o.preferredSkills.map((s) => s.name).join(', ') : 'None listed',
    },
    {
      label: 'Recruitment Stages',
      render: (o) =>
        o?.recruitmentStages?.length ? o.recruitmentStages.join(' → ') : 'Not publicly documented',
    },
    {
      label: 'Selection Intelligence',
      render: (o) => {
        const a = o?.analytics?.[0];
        if (!a) return 'Unavailable in documented records';
        return `${a.isSampleData ? '[Sample Data] ' : ''}${a.sampleSize ?? 'N/A'} documented selects (${a.reportingPeriod})`;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
          Compare Opportunities Side by Side
        </h2>
        <p className="text-sm text-[#53645F] mt-1">
          Evaluate two roles across eligibility, required skills, location, work mode, compensation, deadlines, and available selection intelligence.
        </p>
      </div>

      {/* Selector Bar */}
      <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="compare-first" className="block text-xs font-medium text-[#53645F] mb-1.5">
            First Opportunity
          </label>
          <select
            id="compare-first"
            value={firstId}
            onChange={(e) => handleApplySelection(e.target.value, secondId)}
            className="w-full px-3.5 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
          >
            <option value="">Choose an opportunity</option>
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.title} ({opt.company?.name})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="compare-second" className="block text-xs font-medium text-[#53645F] mb-1.5">
            Second Opportunity
          </label>
          <select
            id="compare-second"
            value={secondId}
            onChange={(e) => handleApplySelection(firstId, e.target.value)}
            className="w-full px-3.5 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
          >
            <option value="">Choose an opportunity</option>
            {options.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.title} ({opt.company?.name})
              </option>
            ))}
          </select>
        </div>
      </section>

      {loading ? (
        <div className="h-72 bg-white border border-[#DCEAE5] rounded-xl animate-pulse" />
      ) : compared.length === 0 ? (
        <div className="bg-white border border-[#DCEAE5] rounded-xl p-8 text-center text-sm text-[#53645F]">
          Select up to two opportunities above to view their side-by-side comparison.
        </div>
      ) : (
        <div className="bg-white border border-[#DCEAE5] rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#E1ECE8] bg-[#F7FAF9]">
                <th className="py-4 px-5 text-xs font-semibold text-[#53645F] w-48">Dimension</th>
                <th className="py-4 px-5 text-sm font-display font-bold text-[#1D2B27]">
                  {left ? (
                    <Link to={`/opportunities/${left.slug}`} className="hover:text-[#1B7A6D]">
                      {left.title}
                    </Link>
                  ) : (
                    'Select first role'
                  )}
                </th>
                <th className="py-4 px-5 text-sm font-display font-bold text-[#1D2B27]">
                  {right ? (
                    <Link to={`/opportunities/${right.slug}`} className="hover:text-[#1B7A6D]">
                      {right.title}
                    </Link>
                  ) : (
                    'Select second role'
                  )}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF4F1] text-sm">
              {rows.map((row) => (
                <tr key={row.label} className="hover:bg-[#F7FAF9]/70 align-top">
                  <td className="py-3.5 px-5 text-xs font-semibold text-[#53645F]">
                    {row.label}
                  </td>
                  <td className="py-3.5 px-5 text-[#1D2B27] leading-relaxed">
                    {left ? row.render(left) : '—'}
                  </td>
                  <td className="py-3.5 px-5 text-[#1D2B27] leading-relaxed">
                    {right ? row.render(right) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
