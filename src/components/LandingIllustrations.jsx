import { Link } from 'react-router-dom';
import { Bell, Briefcase, CheckCircle2, Compass, GraduationCap, TrendingUp } from 'lucide-react';
import { daysUntil, formatDate, formatOpportunityType } from '../services/api.js';

/**
 * Hero scene combining a cheerful illustrated student character,
 * a softly animated career pathway, floating opportunity cards backed by real catalog items
 * (with clean non-fabricated fallback labels), floating skill tokens, and real catalog counts.
 */
export function HeroCareerJourneyVisual({ stats = {}, upcomingDeadlines = [] }) {
  const primaryOpp = upcomingDeadlines[0] || null;
  const secondaryOpp = upcomingDeadlines[1] || null;

  const primaryDaysLeft = primaryOpp ? daysUntil(primaryOpp.applicationDeadline) : null;

  return (
    <div className="relative bg-white border border-[#DCEAE5] rounded-3xl p-5 sm:p-6 shadow-[0_18px_42px_-20px_rgba(29,43,39,0.16)] overflow-hidden">
      {/* Soft mint background wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-12 w-56 h-56 rounded-full bg-[#E8F7F3] opacity-90"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-14 -left-10 w-44 h-44 rounded-full bg-[#A9E5DA]/30"
      />

      {/* Interactive-feel Visual Canvas */}
      <div className="relative min-h-[300px] sm:min-h-[330px] flex flex-col justify-between gap-4">
        {/* Top Row: Floating Skill Tokens & Live Opportunity Card 1 */}
        <div className="flex flex-wrap items-start justify-between gap-3 z-10">
          <div className="flex flex-wrap gap-2 animate-float-reverse">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#1B7A6D] bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg">
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Skills &amp; Readiness</span>
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#1D2B27] bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg">
              <span>Goal Alignment</span>
            </span>
          </div>

          {/* Floating Opportunity Card 1 */}
          <div className="w-full sm:w-60 bg-white/95 backdrop-blur-sm border border-[#A9E5DA] rounded-xl p-3.5 shadow-[0_10px_24px_-12px_rgba(27,122,109,0.22)] animate-float-slow transition-transform duration-200 hover:-translate-y-1">
            {primaryOpp ? (
              <Link to={`/opportunities/${primaryOpp.slug}`} className="block group">
                <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-[#1B7A6D]">
                  <span>{formatOpportunityType(primaryOpp.opportunityType)}</span>
                  {primaryDaysLeft !== null && primaryDaysLeft >= 0 && (
                    <span className="font-mono tabular-nums">{primaryDaysLeft}d left</span>
                  )}
                </div>
                <div className="mt-1 text-xs font-bold text-[#1D2B27] group-hover:text-[#1B7A6D] truncate transition-colors">
                  {primaryOpp.title}
                </div>
                <div className="mt-0.5 text-[11px] text-[#53645F] truncate">
                  {[primaryOpp.company?.name, primaryOpp.location || primaryOpp.country]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </Link>
            ) : (
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1B7A6D]">
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>Internship Opportunity</span>
                </div>
                <div className="mt-1 text-xs font-bold text-[#1D2B27]">
                  Aligned with your academic cohort
                </div>
                <div className="mt-0.5 text-[11px] text-[#53645F]">
                  Clear criteria · Verified source links
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center Scene: Cheerful Student Character + Animated Career Pathway */}
        <div className="relative my-1 flex items-center justify-center">
          <svg
            viewBox="0 0 420 175"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            role="img"
            aria-label="Illustration of a cheerful student following a career growth pathway toward aligned opportunities"
            className="w-full max-w-[400px] h-auto"
          >
            {/* Subtle decorative shapes */}
            <circle cx="52" cy="42" r="14" fill="#E8F7F3" />
            <circle cx="366" cy="36" r="10" fill="#A9E5DA" fillOpacity="0.45" />
            <rect x="312" y="130" width="16" height="16" rx="4" transform="rotate(14 312 130)" fill="#E8F7F3" stroke="#A9E5DA" />

            {/* Soft Career Journey Pathway */}
            <path
              d="M24 148C86 146 116 106 184 108C252 110 278 52 388 38"
              stroke="#E8F7F3"
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M24 148C86 146 116 106 184 108C252 110 278 52 388 38"
              stroke="#35B6A4"
              strokeWidth="3"
              strokeLinecap="round"
              strokeDasharray="8 14"
              className="animate-path-dash"
            />

            {/* Milestone markers on pathway */}
            <circle cx="94" cy="127" r="7" fill="#FFFFFF" stroke="#35B6A4" strokeWidth="2.5" />
            <circle cx="242" cy="94" r="7" fill="#FFFFFF" stroke="#35B6A4" strokeWidth="2.5" />
            <circle cx="386" cy="38" r="10" fill="#35B6A4" />
            <path d="M382 38L385 41L391 34" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

            {/* Cheerful Student Character */}
            <g transform="translate(132, 22)">
              {/* Ground shadow */}
              <ellipse cx="42" cy="122" rx="28" ry="6" fill="#A9E5DA" fillOpacity="0.45" />
              {/* Legs */}
              <path d="M34 88L27 118" stroke="#1D2B27" strokeWidth="6" strokeLinecap="round" />
              <path d="M48 88L58 117" stroke="#1D2B27" strokeWidth="6" strokeLinecap="round" />
              {/* Shoes */}
              <ellipse cx="25" cy="120" rx="6" ry="3.2" fill="#35B6A4" />
              <ellipse cx="60" cy="119" rx="6" ry="3.2" fill="#35B6A4" />
              {/* Torso / Sweater in brand turquoise */}
              <rect x="26" y="48" width="32" height="44" rx="13" fill="#35B6A4" />
              {/* Collar detail */}
              <path d="M35 48C38 54 46 54 49 48" fill="#E8F7F3" />
              {/* Backpack strap */}
              <path d="M31 50L31 86" stroke="#1B7A6D" strokeWidth="3" strokeLinecap="round" />
              {/* Left arm holding notebook */}
              <path d="M27 56C17 62 15 74 23 78" stroke="#35B6A4" strokeWidth="7" strokeLinecap="round" />
              {/* Notebook / tablet */}
              <rect x="11" y="69" width="18" height="22" rx="3" transform="rotate(-10 11 69)" fill="#FFFFFF" stroke="#1D2B27" strokeWidth="1.8" />
              <line x1="15" y1="75" x2="24" y2="73" stroke="#35B6A4" strokeWidth="1.8" strokeLinecap="round" />
              <line x1="16" y1="80" x2="23" y2="79" stroke="#A9E5DA" strokeWidth="1.8" strokeLinecap="round" />
              {/* Right arm waving optimistically */}
              <path d="M56 56C66 50 74 42 78 33" stroke="#35B6A4" strokeWidth="7" strokeLinecap="round" />
              <circle cx="79" cy="31" r="4.5" fill="#F4C7A1" />
              {/* Neck & Head */}
              <rect x="38" y="38" width="8" height="11" rx="4" fill="#F4C7A1" />
              <circle cx="42" cy="26" r="15" fill="#F4C7A1" />
              {/* Hair */}
              <path d="M27 25C27 14 35 9 43 9C52 9 57 16 57 24C53 19 46 18 39 18C33 18 29 21 27 25Z" fill="#1D2B27" />
              {/* Cheerful face */}
              <circle cx="37" cy="26" r="1.6" fill="#1D2B27" />
              <circle cx="47" cy="26" r="1.6" fill="#1D2B27" />
              <path d="M37 32C39.5 34.8 44.5 34.8 47 32" stroke="#1D2B27" strokeWidth="1.8" strokeLinecap="round" />
              {/* Soft cheeks */}
              <circle cx="33" cy="29.5" r="2.2" fill="#E8998D" fillOpacity="0.45" />
              <circle cx="51" cy="29.5" r="2.2" fill="#E8998D" fillOpacity="0.45" />
            </g>
          </svg>
        </div>

        {/* Bottom Row: Second Floating Card + Live Catalog Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end z-10">
          <div className="sm:col-span-6 bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-3.5 animate-float-reverse transition-transform duration-200 hover:-translate-y-1">
            {secondaryOpp ? (
              <Link to={`/opportunities/${secondaryOpp.slug}`} className="block group">
                <div className="text-[11px] font-semibold text-[#1B7A6D]">
                  {formatOpportunityType(secondaryOpp.opportunityType)} ·{' '}
                  {formatDate(secondaryOpp.applicationDeadline, { utcDateOnly: true })}
                </div>
                <div className="mt-0.5 text-xs font-bold text-[#1D2B27] group-hover:text-[#1B7A6D] truncate transition-colors">
                  {secondaryOpp.title}
                </div>
                <div className="text-[11px] text-[#53645F] truncate">
                  {[secondaryOpp.company?.name, secondaryOpp.location || secondaryOpp.country]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </Link>
            ) : (
              <div>
                <div className="text-[11px] font-semibold text-[#1B7A6D]">
                  Full-Time &amp; Graduate Roles
                </div>
                <div className="mt-0.5 text-xs font-bold text-[#1D2B27]">
                  Compare fit &amp; eligibility side by side
                </div>
                <div className="text-[11px] text-[#53645F]">
                  Focused effort on strong-match roles
                </div>
              </div>
            )}
          </div>

          <div className="sm:col-span-6 bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-3.5 grid grid-cols-2 divide-x divide-[#A9E5DA]/70">
            <div className="pr-3">
              <div className="text-[11px] text-[#53645F]">Published Roles</div>
              <div className="font-mono tabular-nums text-xl font-bold text-[#1D2B27]">
                {stats.publishedOpportunities ?? '—'}
              </div>
            </div>
            <div className="pl-3">
              <div className="text-[11px] text-[#53645F]">Cohort Datasets</div>
              <div className="font-mono tabular-nums text-xl font-bold text-[#1D2B27]">
                {stats.analyticsBackedOpportunities ?? '—'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Section 2 Illustration: Discover Opportunities
 */
export function DiscoverIllustration() {
  return (
    <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold text-[#1B7A6D]">
        <span className="inline-flex items-center gap-1.5">
          <Compass className="w-4 h-4" />
          <span>Structured Opportunity Discovery</span>
        </span>
        <span className="font-mono">India &amp; Global</span>
      </div>

      <div className="space-y-3">
        <div className="bg-white border border-[#DCEAE5] rounded-xl p-4 flex items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#1B7A6D]">Internship · Hybrid</div>
            <div className="text-sm font-bold text-[#1D2B27] truncate">
              Filter by academic year, degree &amp; skills
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-[#35B6A4] shrink-0" />
        </div>

        <div className="bg-white border border-[#DCEAE5] rounded-xl p-4 flex items-center justify-between gap-3 transition-transform duration-200 hover:-translate-y-0.5">
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#1B7A6D]">Full-Time · Global &amp; India</div>
            <div className="text-sm font-bold text-[#1D2B27] truncate">
              Verify official source links before applying
            </div>
          </div>
          <CheckCircle2 className="w-5 h-5 text-[#35B6A4] shrink-0" />
        </div>
      </div>
    </div>
  );
}

/**
 * Section 3 Illustration: Understand Selection Intelligence
 */
export function UnderstandIllustration() {
  const bars = [
    { label: 'Core CS & DSA Foundations', width: '82%' },
    { label: 'Project & System Execution', width: '68%' },
    { label: 'Relevant Degree Cohort', width: '74%' },
  ];

  return (
    <div className="bg-white border border-[#DCEAE5] rounded-2xl p-6 space-y-5 shadow-[0_12px_30px_-18px_rgba(29,43,39,0.12)]">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-xs font-semibold text-[#1B7A6D]">Aggregate Cohort Patterns</div>
          <div className="text-sm font-bold text-[#1D2B27] mt-0.5">
            Illustrative pattern view (never individual profiles)
          </div>
        </div>
        <TrendingUp className="w-5 h-5 text-[#35B6A4] shrink-0" />
      </div>

      <div className="space-y-3.5">
        {bars.map((bar) => (
          <div key={bar.label} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#53645F]">
              <span>{bar.label}</span>
              <span className="font-mono text-[#1B7A6D]">Cohort trend</span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#E8F7F3] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#35B6A4]"
                style={{ width: bar.width }}
              />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-[#53645F] pt-2 border-t border-[#EDF4F1]">
        Publicly documented distributions and source gaps are shown transparently — probabilities are never fabricated.
      </p>
    </div>
  );
}

/**
 * Section 4 Illustration: Focus Effort Wisely
 */
export function FocusIllustration() {
  return (
    <div className="bg-white border border-[#DCEAE5] rounded-2xl p-6 space-y-4">
      <div className="text-xs font-semibold text-[#1B7A6D]">
        Side-by-Side Comparison &amp; Alignment
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-4 space-y-2">
          <div className="font-bold text-[#1D2B27]">Role Option A</div>
          <div className="text-[#1B7A6D] font-semibold">Strong Match</div>
          <p className="text-[#53645F] leading-relaxed">
            Degree, graduation cohort &amp; core skills align with criteria.
          </p>
        </div>
        <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-4 space-y-2">
          <div className="font-bold text-[#1D2B27]">Role Option B</div>
          <div className="text-[#53645F] font-semibold">Not a Strong Match</div>
          <p className="text-[#53645F] leading-relaxed">
            Identifies specific skill or cohort gap to build toward later.
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Section 5 Illustration: Grow & Stay Ready
 */
export function GrowIllustration() {
  const milestones = [
    { step: '01', title: 'Identify missing skills honestly', detail: 'Spot real gaps vs. unstated role notes' },
    { step: '02', title: 'Save & prioritize by deadline', detail: 'Keep approaching dates top of mind' },
    { step: '03', title: 'Set calm 0–30 day reminders', detail: 'Prepare deliberately, never rush last-minute' },
  ];

  return (
    <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-2xl p-6 space-y-4">
      <div className="flex items-center justify-between text-xs font-semibold text-[#1B7A6D]">
        <span>Readiness &amp; Reminder Rhythm</span>
        <Bell className="w-4 h-4" />
      </div>
      <div className="divide-y divide-[#E1ECE8]">
        {milestones.map((m) => (
          <div key={m.step} className="py-3 first:pt-0 last:pb-0 flex items-start gap-3">
            <span className="font-mono tabular-nums text-xs font-bold text-[#1B7A6D] bg-[#E8F7F3] px-2 py-1 rounded-md shrink-0">
              {m.step}
            </span>
            <div>
              <div className="text-sm font-semibold text-[#1D2B27]">{m.title}</div>
              <div className="text-xs text-[#53645F]">{m.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
