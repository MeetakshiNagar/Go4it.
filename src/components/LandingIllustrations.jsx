import { Link } from 'react-router-dom';
import { Briefcase, Compass, Sparkles, TrendingUp } from 'lucide-react';
import { daysUntil } from '../services/api.js';

/**
 * Custom monogram/logo badge for floating opportunity cards (strictly initials, no fake external logos).
 */
function CompanyMonogram({ name = 'Go4it' }) {
  const letters = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || '')
    .join('') || 'G4';

  return (
    <span
      aria-hidden="true"
      className="w-8 h-8 rounded-lg bg-[#E8F7F3] border border-[#A9E5DA] text-[#1B7A6D] font-display font-bold text-xs inline-flex items-center justify-center shrink-0"
    >
      {letters}
    </span>
  );
}

/**
 * Floating real-catalog opportunity card inside the hero illustration.
 */
function HeroFloatingCard({ opp, fallbackTitle, fallbackSub, className = '' }) {
  if (!opp) {
    return (
      <div
        className={`bg-white/95 backdrop-blur-sm border border-[#DCEAE5] rounded-2xl px-3.5 py-2.5 shadow-[0_12px_28px_-14px_rgba(29,43,39,0.2)] flex items-center gap-2.5 ${className}`}
      >
        <span className="w-8 h-8 rounded-lg bg-[#E8F7F3] border border-[#A9E5DA] text-[#1B7A6D] inline-flex items-center justify-center shrink-0">
          <Briefcase className="w-4 h-4" />
        </span>
        <div className="min-w-0">
          <div className="text-xs font-bold text-[#1D2B27] truncate">{fallbackTitle}</div>
          <div className="text-[11px] text-[#53645F] truncate">{fallbackSub}</div>
        </div>
      </div>
    );
  }

  const daysLeft = daysUntil(opp.applicationDeadline);

  return (
    <Link
      to={`/opportunities/${opp.slug}`}
      className={`group bg-white/95 backdrop-blur-sm border border-[#DCEAE5] hover:border-[#35B6A4] rounded-2xl px-3.5 py-2.5 shadow-[0_14px_30px_-14px_rgba(29,43,39,0.22)] flex items-center gap-2.5 transition-all duration-200 hover:-translate-y-1 ${className}`}
    >
      <CompanyMonogram name={opp.company?.name || opp.title} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-[#1D2B27] group-hover:text-[#1B7A6D] truncate transition-colors">
            {opp.company?.name || 'Opportunity'}
          </span>
          {opp.isSampleData && (
            <span className="text-[10px] font-medium text-[#1B7A6D] shrink-0">· Sample</span>
          )}
        </div>
        <div className="text-[11px] text-[#53645F] truncate">{opp.title}</div>
        {daysLeft !== null && daysLeft >= 0 && (
          <div className="text-[10px] font-mono tabular-nums text-[#1B7A6D]">
            {daysLeft === 0 ? 'Due today' : `${daysLeft}d left`}
          </div>
        )}
      </div>
    </Link>
  );
}

/**
 * Hero artwork inspired by the reference:
 * Soft mint-aqua hills, winding career path toward a goal trophy,
 * cheerful seated student with laptop & backpack, botanical foliage,
 * and 3 floating opportunity cards populated from the live catalog.
 */
export function HeroCareerJourneyVisual({ opportunities = [] }) {
  const cardOne = opportunities[0] || null;
  const cardTwo = opportunities[1] || null;
  const cardThree = opportunities[2] || null;

  return (
    <div className="relative w-full min-h-[360px] sm:min-h-[420px] rounded-3xl overflow-hidden bg-gradient-to-br from-[#F7FAF9] via-[#E8F7F3] to-[#C8EFE7] border border-[#DCEAE5]/90 p-4 sm:p-6 flex items-center justify-center">
      {/* Soft clouds & sky washes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 right-6 w-52 h-52 rounded-full bg-white/55 blur-xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-24 bg-gradient-to-t from-white/75 via-white/30 to-transparent"
      />

      {/* Full Scenic SVG Background + Cheerful Student */}
      <svg
        viewBox="0 0 560 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Illustration of a smiling student with a laptop sitting along a winding career path leading toward a goal trophy"
        className="relative z-0 w-full h-auto max-w-[540px]"
      >
        {/* Distant hills */}
        <path
          d="M0 330C95 270 175 295 265 255C355 215 440 165 560 205V400H0V330Z"
          fill="#BDECE3"
          fillOpacity="0.65"
        />
        <path
          d="M170 365C260 280 355 225 435 190C495 164 532 170 560 185V400H170V365Z"
          fill="#8FD9CB"
          fillOpacity="0.65"
        />

        {/* Winding Career Pathway up the hill */}
        <path
          d="M275 365C325 322 390 315 380 282C370 250 432 238 452 212C468 190 446 172 478 148"
          stroke="#FFFFFF"
          strokeOpacity="0.88"
          strokeWidth="24"
          strokeLinecap="round"
        />
        <path
          d="M275 365C325 322 390 315 380 282C370 250 432 238 452 212C468 190 446 172 478 148"
          stroke="#35B6A4"
          strokeOpacity="0.55"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="7 12"
          className="animate-path-dash"
        />

        {/* Summit Trophy */}
        <g transform="translate(454, 72)">
          <circle cx="24" cy="24" r="24" fill="#FFF8E1" fillOpacity="0.7" />
          <path
            d="M14 14H34V22C34 27.5 29.5 32 24 32C18.5 32 14 27.5 14 22V14Z"
            fill="#F4B740"
          />
          <path
            d="M14 16H9C9 21 11 24 14 24M34 16H39C39 21 37 24 34 24"
            stroke="#E59E23"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <rect x="21.5" y="32" width="5" height="7" fill="#E59E23" />
          <rect x="16" y="39" width="16" height="4" rx="2" fill="#D48817" />
          <path
            d="M24 18.5L25.4 21.3L28.5 21.7L26.2 23.9L26.8 27L24 25.5L21.2 27L21.8 23.9L19.5 21.7L22.6 21.3L24 18.5Z"
            fill="#FFF8E1"
          />
        </g>

        {/* Left & Right Botanical Leaves */}
        <g transform="translate(32, 265)">
          <path d="M36 86C32 54 18 28 4 14C24 22 42 46 44 86H36Z" fill="#78CBB9" />
          <path d="M44 86C48 48 64 18 82 6C74 28 60 54 52 86H44Z" fill="#35B6A4" />
          <path d="M26 86C16 68 6 58 0 54C12 58 24 68 32 86H26Z" fill="#A9E5DA" />
        </g>
        <g transform="translate(432, 276)">
          <path d="M34 78C30 48 16 26 2 14C20 22 36 44 40 78H34Z" fill="#78CBB9" />
          <path d="M42 78C46 44 62 18 78 8C70 28 56 50 48 78H42Z" fill="#35B6A4" />
        </g>

        {/* Soft white foreground clouds */}
        <ellipse cx="140" cy="358" rx="95" ry="26" fill="#FFFFFF" fillOpacity="0.92" />
        <ellipse cx="270" cy="364" rx="115" ry="28" fill="#FFFFFF" fillOpacity="0.95" />
        <ellipse cx="410" cy="358" rx="92" ry="24" fill="#FFFFFF" fillOpacity="0.9" />

        {/* Cheerful Seated Student Character */}
        <g transform="translate(148, 86)">
          {/* Ground shadow */}
          <ellipse cx="122" cy="252" rx="74" ry="12" fill="#A9E5DA" fillOpacity="0.5" />

          {/* Backpack */}
          <rect x="132" y="102" width="46" height="66" rx="18" fill="#2A9C8C" />
          <rect x="142" y="114" width="28" height="36" rx="10" fill="#35B6A4" />

          {/* Crossed legs / denim */}
          <path
            d="M78 196C56 206 50 232 76 238L130 238C144 238 156 228 154 212L144 192H78Z"
            fill="#1D5E5A"
          />
          <path
            d="M164 196C188 206 194 232 168 238L112 238C100 238 92 228 96 214L108 192H164Z"
            fill="#24736D"
          />
          {/* Sneakers */}
          <ellipse cx="62" cy="236" rx="18" ry="10" fill="#FFFFFF" stroke="#DCEAE5" strokeWidth="2" />
          <ellipse cx="182" cy="236" rx="18" ry="10" fill="#FFFFFF" stroke="#DCEAE5" strokeWidth="2" />

          {/* Cream Hoodie Torso */}
          <path
            d="M78 122C78 104 94 94 120 94C146 94 162 104 162 122L166 194H74L78 122Z"
            fill="#FAF7F0"
            stroke="#E5E1D8"
            strokeWidth="2"
          />
          {/* Hoodie strings */}
          <line x1="112" y1="108" x2="110" y2="132" stroke="#D1CCC0" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="128" y1="108" x2="130" y2="132" stroke="#D1CCC0" strokeWidth="2.5" strokeLinecap="round" />
          {/* Subtle Go4it arrow emblem on hoodie */}
          <path
            d="M136 128L146 123L142 133L140 129L136 128Z"
            fill="#35B6A4"
          />

          {/* Raised Cheering Arm */}
          <path
            d="M154 114C172 90 178 58 178 30"
            stroke="#FAF7F0"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path
            d="M154 114C172 90 178 58 178 30"
            stroke="#E5E1D8"
            strokeWidth="2"
            strokeLinecap="round"
          />
          {/* Raised Fist/Hand */}
          <circle cx="178" cy="22" r="11" fill="#F5C39F" />

          {/* Sparkles near cheering hand */}
          <path d="M148 12L143 2" stroke="#F4B740" strokeWidth="3" strokeLinecap="round" />
          <path d="M138 22L128 18" stroke="#F4B740" strokeWidth="3" strokeLinecap="round" />
          <path d="M158 8L161 -2" stroke="#F4B740" strokeWidth="3" strokeLinecap="round" />

          {/* Left Arm holding laptop */}
          <path
            d="M84 118C66 138 66 164 86 174"
            stroke="#FAF7F0"
            strokeWidth="18"
            strokeLinecap="round"
          />

          {/* Laptop */}
          <g transform="translate(80, 144) rotate(-6)">
            <rect x="0" y="0" width="76" height="50" rx="7" fill="#E4ECE9" stroke="#C5D6D0" strokeWidth="2" />
            <circle cx="38" cy="25" r="4.5" fill="#A9E5DA" />
          </g>

          {/* Hair back */}
          <path
            d="M82 54C70 72 64 106 72 128C82 114 90 100 94 84L146 84C150 96 152 108 158 118C164 92 158 56 140 42C122 28 94 34 82 54Z"
            fill="#4A2C23"
          />

          {/* Neck & Face */}
          <rect x="112" y="84" width="16" height="16" rx="6" fill="#F5C39F" />
          <circle cx="120" cy="64" r="24" fill="#F5C39F" />
          {/* Hair bangs */}
          <path
            d="M95 58C97 42 110 34 124 36C138 38 146 48 145 60C138 50 129 46 119 48C109 50 101 53 95 58Z"
            fill="#4A2C23"
          />
          {/* Happy closed-arc smiling eyes & bright smile */}
          <path d="M106 62C108 59 112 59 114 62" stroke="#3D241C" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M126 62C128 59 132 59 134 62" stroke="#3D241C" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="104" cy="68" r="4" fill="#F09A8B" fillOpacity="0.45" />
          <circle cx="136" cy="68" r="4" fill="#F09A8B" fillOpacity="0.45" />
          <path
            d="M111 72C115 79 125 79 129 72H111Z"
            fill="#FFFFFF"
            stroke="#C96A5B"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      </svg>

      {/* Floating Opportunity Cards Overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 p-3 sm:p-5">
        <div className="pointer-events-auto absolute top-3 left-1/2 -translate-x-1/2 sm:left-[44%] w-48 sm:w-52 animate-float-slow">
          <HeroFloatingCard
            opp={cardOne}
            fallbackTitle="Software Engineering"
            fallbackSub="Verified official source links"
          />
        </div>

        <div className="pointer-events-auto hidden sm:block absolute top-[34%] left-3 sm:left-4 w-44 sm:w-48 animate-float-reverse">
          <HeroFloatingCard
            opp={cardTwo}
            fallbackTitle="Internship Roles"
            fallbackSub="Clear degree & year criteria"
          />
        </div>

        <div className="pointer-events-auto hidden sm:block absolute top-[44%] right-3 sm:right-4 w-44 sm:w-48 animate-float-slow">
          <HeroFloatingCard
            opp={cardThree}
            fallbackTitle="Graduate Hiring"
            fallbackSub="Aggregate cohort insights"
          />
        </div>
      </div>
    </div>
  );
}

/**
 * Custom feature card icon illustrations matching the 4-card strip in the reference.
 */
export function FeatureCardIcon({ kind }) {
  if (kind === 'discover') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12 mx-auto" aria-hidden="true">
        <circle cx="28" cy="28" r="16" fill="#FFFFFF" stroke="#35B6A4" strokeWidth="3.2" />
        <rect x="20" y="27" width="4" height="9" rx="1.5" fill="#A9E5DA" />
        <rect x="26" y="22" width="4" height="14" rx="1.5" fill="#35B6A4" />
        <rect x="32" y="24" width="4" height="12" rx="1.5" fill="#1B7A6D" />
        <path d="M40 40L52 52" stroke="#1B7A6D" strokeWidth="4.5" strokeLinecap="round" />
      </svg>
    );
  }

  if (kind === 'understand') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12 mx-auto" aria-hidden="true">
        <path d="M32 8V13M15 16L19 20M49 16L45 20M11 32H16M48 32H53" stroke="#F4B740" strokeWidth="2.8" strokeLinecap="round" />
        <path
          d="M22 32C22 26 26.5 21 32 21C37.5 21 42 26 42 32C42 36.2 39.4 39.2 37.5 41.5C36.6 42.6 36 44 36 45H28C28 44 27.4 42.6 26.5 41.5C24.6 39.2 22 36.2 22 32Z"
          fill="#F9CF63"
          stroke="#E59E23"
          strokeWidth="2.2"
        />
        <rect x="27" y="46" width="10" height="4" rx="2" fill="#829B95" />
        <rect x="28.5" y="51" width="7" height="3.5" rx="1.75" fill="#53645F" />
      </svg>
    );
  }

  if (kind === 'focus') {
    return (
      <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12 mx-auto" aria-hidden="true">
        <path d="M32 41V24" stroke="#1B7A6D" strokeWidth="3" strokeLinecap="round" />
        <path d="M32 29C22 29 17 22 17 15C25 15 32 20 32 29Z" fill="#35B6A4" />
        <path d="M32 25C42 25 47 18 47 11C39 11 32 16 32 25Z" fill="#5ED1BF" />
        <path d="M22 41H42L39 54H25L22 41Z" fill="#3A6B63" />
        <rect x="20" y="38" width="24" height="5" rx="2.5" fill="#2A534D" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" fill="none" className="w-12 h-12 mx-auto" aria-hidden="true">
      <path d="M26 42L19 49L23 51L28 45" fill="#F4B740" />
      <path d="M23 36L16 34L21 26L28 29" fill="#35B6A4" />
      <path d="M36 41L41 48L46 43L40 35" fill="#35B6A4" />
      <path
        d="M46 16C34 17 25 25 23 36L31 44C42 42 50 33 51 21L46 16Z"
        fill="#FFFFFF"
        stroke="#35B6A4"
        strokeWidth="2.5"
      />
      <path d="M46 16L51 21L44 24L43 19L46 16Z" fill="#E66C5C" />
      <circle cx="37" cy="29" r="4.5" fill="#A9E5DA" stroke="#1B7A6D" strokeWidth="2" />
    </svg>
  );
}

/**
 * Tilted analytics browser-window graphic matching the bottom-left section of the reference.
 */
export function AnalyticsPreviewIllustration() {
  return (
    <div className="relative mx-auto max-w-[330px] pt-2">
      <div className="relative bg-white border border-[#DCEAE5] rounded-2xl p-4 shadow-[0_18px_38px_-18px_rgba(29,43,39,0.18)] transform -rotate-2 transition-transform duration-300 hover:rotate-0">
        {/* Window controls */}
        <div className="flex items-center justify-between pb-3 border-b border-[#EDF4F1]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#F29D8F]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#F4C96B]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#35B6A4]" />
          </div>
          <span className="text-[10px] font-medium text-[#53645F]">Aggregate Trends</span>
        </div>

        {/* Chart Area */}
        <div className="grid grid-cols-12 gap-3 items-end pt-4">
          {/* Bar Chart */}
          <div className="col-span-7 flex items-end justify-between gap-1.5 h-28 px-1">
            {[36, 48, 62, 54, 78, 92].map((h, i) => (
              <div
                key={i}
                className="w-full rounded-t-md"
                style={{
                  height: `${h}%`,
                  backgroundColor: i % 2 === 0 ? '#A9E5DA' : '#35B6A4',
                }}
              />
            ))}
          </div>

          {/* Donut + Trend Icon */}
          <div className="col-span-5 flex flex-col items-center gap-2.5">
            <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
              <circle cx="32" cy="32" r="24" fill="#E8F7F3" />
              <path d="M32 32V8A24 24 0 0 1 56 32H32Z" fill="#F4B740" />
              <path d="M32 32H56A24 24 0 0 1 20 52.8L32 32Z" fill="#35B6A4" />
              <path d="M32 32L20 52.8A24 24 0 0 1 32 8V32Z" fill="#78CBB9" />
              <circle cx="32" cy="32" r="9" fill="#FFFFFF" />
            </svg>
            <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#35B6A4] text-white text-[10px] font-semibold">
              <TrendingUp className="w-3 h-3" />
              <span>Cohorts</span>
            </div>
          </div>
        </div>
      </div>

      {/* Subtle accent spark badge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-1 -right-2 text-[#F4B740]"
      >
        <Sparkles className="w-5 h-5" />
      </div>
    </div>
  );
}

export function SectionIconPill({ children }) {
  return (
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#E8F7F3] text-[#1B7A6D]">
      {children || <Compass className="w-4 h-4" />}
    </span>
  );
}
