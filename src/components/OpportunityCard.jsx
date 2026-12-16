import { Link } from 'react-router-dom';
import { Bookmark, GitCompare } from 'lucide-react';
import {
  daysUntil,
  formatDate,
  formatOpportunityType,
  formatWorkMode,
} from '../services/api.js';

export default function OpportunityCard({
  opportunity,
  onToggleSave,
  compareIds = [],
  onToggleCompare,
  showMatchLabel = true,
}) {
  const daysLeft = daysUntil(opportunity.applicationDeadline);
  const isCompared = compareIds.includes(opportunity.id);

  const eligibilitySummaryParts = [];
  if (opportunity.eligibility?.allowedAcademicYears?.length) {
    eligibilitySummaryParts.push(opportunity.eligibility.allowedAcademicYears.slice(0, 2).join(', '));
  }
  if (opportunity.eligibility?.allowedDegrees?.length) {
    eligibilitySummaryParts.push(opportunity.eligibility.allowedDegrees.slice(0, 2).join(', '));
  }
  if (opportunity.eligibility?.minCgpa) {
    eligibilitySummaryParts.push(
      `Min ${opportunity.eligibility.minCgpa}/${opportunity.eligibility.cgpaScale || '10.0'}`
    );
  }

  return (
    <article className="bg-white border border-[#DCEAE5] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-[#A9E5DA] transition-colors">
      <div className="space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium text-[#1B7A6D] truncate">
              {opportunity.company?.name || 'Company'}
            </div>
            <Link
              to={`/opportunities/${opportunity.slug}`}
              className="mt-1 block font-display text-base font-semibold text-[#1D2B27] hover:text-[#1B7A6D] transition-colors leading-snug"
            >
              {opportunity.title}
            </Link>
          </div>

          {showMatchLabel && opportunity.alignmentResult && (
            <span
              className={`text-xs font-semibold whitespace-nowrap shrink-0 ${
                opportunity.alignmentResult === 'Strong Match'
                  ? 'text-[#1B7A6D]'
                  : 'text-[#53645F]'
              }`}
            >
              {opportunity.alignmentResult}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#53645F]">
          <span>{formatOpportunityType(opportunity.opportunityType)}</span>
          {(opportunity.location || opportunity.country) && (
            <>
              <span aria-hidden="true">·</span>
              <span>{opportunity.location || opportunity.country}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatWorkMode(opportunity.workMode)}</span>
          {opportunity.isSampleData && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-[#1B7A6D]">Sample Data</span>
            </>
          )}
        </div>

        {opportunity.description && (
          <p className="text-sm text-[#53645F] line-clamp-2 leading-relaxed">
            {opportunity.description}
          </p>
        )}

        {eligibilitySummaryParts.length > 0 && (
          <div className="text-xs text-[#53645F] pt-1">
            <span className="font-medium text-[#1D2B27]">Eligibility: </span>
            {eligibilitySummaryParts.join(' · ')}
          </div>
        )}

        {opportunity.requiredSkills?.length > 0 && (
          <div className="text-xs text-[#53645F]">
            <span className="font-medium text-[#1D2B27]">Skills: </span>
            {opportunity.requiredSkills.map((s) => s.name).join(', ')}
          </div>
        )}
      </div>

      <div className="pt-3 border-t border-[#EDF4F1] flex items-center justify-between gap-3">
        <div className="text-xs tabular-nums text-[#53645F]">
          {opportunity.applicationDeadline ? (
            <span>
              Deadline: <strong className="font-medium text-[#1D2B27]">{formatDate(opportunity.applicationDeadline, { utcDateOnly: true })}</strong>
              {daysLeft !== null && daysLeft >= 0 ? ` (${daysLeft}d left)` : ''}
            </span>
          ) : (
            <span>Rolling / deadline not listed</span>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onToggleCompare && (
            <button
              type="button"
              onClick={() => onToggleCompare(opportunity.id)}
              title={isCompared ? 'Remove from comparison' : 'Add to comparison'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                isCompared
                  ? 'bg-[#E8F7F3] border-[#35B6A4] text-[#1B7A6D]'
                  : 'bg-white border-[#DCEAE5] text-[#53645F] hover:border-[#35B6A4]'
              }`}
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>{isCompared ? 'Compared' : 'Compare'}</span>
            </button>
          )}

          {onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(opportunity)}
              title={opportunity.isSaved ? 'Remove bookmark' : 'Save opportunity'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                opportunity.isSaved
                  ? 'bg-[#E8F7F3] border-[#35B6A4] text-[#1B7A6D]'
                  : 'bg-white border-[#DCEAE5] text-[#53645F] hover:border-[#35B6A4]'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" />
              <span>{opportunity.isSaved ? 'Saved' : 'Save'}</span>
            </button>
          )}

          <Link
            to={`/opportunities/${opportunity.slug}`}
            className="px-3 py-1.5 text-xs font-medium text-[#1B7A6D] bg-[#E8F7F3] hover:bg-[#A9E5DA]/50 rounded-lg transition-colors whitespace-nowrap"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
}
