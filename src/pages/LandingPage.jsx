import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  Compass,
  GitCompare,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import { apiRequest, daysUntil, formatDate } from '../services/api.js';

function useScrollReveal() {
  const ref = useRef(null);
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return true;
    return !('IntersectionObserver' in window);
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
            break;
          }
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return [ref, visible];
}

const PREVIEW_STEPS = [
  {
    id: 'discover',
    label: 'Glimpse',
    title: 'Discover structured roles across India & worldwide',
    detail:
      'Filter internships and full-time openings by academic year, degree, work mode, technical skills, and fixed application deadlines without wading through vague listings.',
    highlights: [
      'Direct links to official opportunity pages',
      'Clear separation of verified vs. sample records',
      'Side-by-side comparison across two roles',
    ],
  },
  {
    id: 'grasp',
    label: 'Grasp',
    title: 'Understand selection patterns from documented cohorts',
    detail:
      'Inspect aggregate cohort distributions—degrees, branches, academic standing, and commonly observed technical skills—while keeping individual candidates strictly private.',
    highlights: [
      'Aggregate cohort insights only, never individual profiles',
      'Zero fabricated selection probabilities',
      'Explicit disclosure of unavailable fields & source gaps',
    ],
  },
  {
    id: 'grow',
    label: 'Grow',
    title: 'Check personal alignment and never miss a deadline',
    detail:
      'Match your degree, graduation year, CGPA, and skills against established criteria, bookmark roles, track status from Planned onward, and set 0–30 day reminders.',
    highlights: [
      'Qualitative Strong Match / Not a Strong Match analysis',
      'Custom 0–30 day deadline reminders (auto-disabled when Applied)',
      'Saved list sorting by approaching deadlines',
    ],
  },
];

export default function LandingPage() {
  const [summary, setSummary] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePreview, setActivePreview] = useState('discover');

  const [capabilitiesRef, capabilitiesVisible] = useScrollReveal();
  const [workflowRef, workflowVisible] = useScrollReveal();
  const [accessRef, accessVisible] = useScrollReveal();

  useEffect(() => {
    apiRequest('/api/opportunities/dashboard')
      .then((res) => setSummary(res))
      .catch(() => setSummary(null));
  }, []);

  const stats = summary?.stats || {};
  const upcomingDeadlines = summary?.upcomingDeadlines?.slice(0, 3) || [];
  const currentStep = PREVIEW_STEPS.find((s) => s.id === activePreview) || PREVIEW_STEPS[0];

  return (
    <div className="min-h-screen bg-[#F7FAF9] text-[#53645F] flex flex-col">
      {/* Clean 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E1ECE8]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#35B6A4] rounded-lg"
          >
            <BrandMark size={30} />
            <span className="font-display text-lg font-bold tracking-tight text-[#1D2B27] whitespace-nowrap">
              Go4it
            </span>
          </Link>

          <nav
            className="hidden md:flex items-center gap-6 text-sm font-medium text-[#53645F]"
            aria-label="Primary navigation"
          >
            <Link
              to="/explore"
              className="hover:text-[#1D2B27] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Opportunities
            </Link>
            <Link
              to="/analytics"
              className="hover:text-[#1D2B27] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Selection Intelligence
            </Link>
            <Link
              to="/analysis"
              className="hover:text-[#1D2B27] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Career Analysis
            </Link>
            <Link
              to="/compare"
              className="hover:text-[#1D2B27] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Compare
            </Link>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/auth"
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Login / Sign Up
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-[#53645F] hover:text-[#1D2B27] rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#E1ECE8] bg-white px-4 py-3 flex flex-col gap-2 text-sm font-medium">
            <Link
              to="/explore"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-[#1D2B27] hover:text-[#1B7A6D]"
            >
              Opportunities
            </Link>
            <Link
              to="/analytics"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-[#1D2B27] hover:text-[#1B7A6D]"
            >
              Selection Intelligence
            </Link>
            <Link
              to="/analysis"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-[#1D2B27] hover:text-[#1B7A6D]"
            >
              Career Analysis
            </Link>
            <Link
              to="/compare"
              onClick={() => setMobileMenuOpen(false)}
              className="py-2 text-[#1D2B27] hover:text-[#1B7A6D]"
            >
              Compare
            </Link>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-[#E1ECE8] bg-gradient-to-b from-white via-[#F7FAF9] to-[#E8F7F3]/55">
          {/* Ambient geometric accents (compositor-only transforms) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 w-[440px] h-[440px] rounded-full bg-[#E8F7F3] opacity-90 animate-float-slow"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-8 w-[280px] h-[280px] rounded-full bg-[#A9E5DA]/30 animate-float-reverse"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 240 240"
            fill="none"
            className="pointer-events-none hidden lg:block absolute top-10 right-[42%] w-40 h-40 opacity-35 animate-float-reverse"
          >
            <circle cx="120" cy="120" r="92" stroke="#A9E5DA" strokeWidth="1.25" strokeDasharray="6 8" />
            <circle cx="120" cy="120" r="56" stroke="#35B6A4" strokeWidth="1.25" strokeOpacity="0.45" />
          </svg>

          <div className="relative max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 animate-fade-up">
              <div className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-[#1B7A6D]">
                <BrandMark size={22} />
                <span>Go4it — Glimpse. Grasp. Grow.</span>
              </div>

              <h1
                className="font-display font-bold text-[#1D2B27] tracking-tight text-balance leading-[1.1]"
                style={{ fontSize: 'clamp(2.15rem, 4.1vw, 3.45rem)' }}
              >
                Discover career opportunities and understand how selection works
              </h1>

              <p className="text-base sm:text-lg text-[#53645F] leading-relaxed max-w-2xl">
                Built for university students and recent graduates. Explore internships and full-time roles across India and worldwide, inspect aggregate hiring patterns from documented cohorts, and see how your academic background aligns before applying.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-1">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <span>Login / Sign Up</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1D2B27] bg-white hover:bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <Compass className="w-4 h-4 text-[#1B7A6D]" />
                  <span>Explore Without an Account</span>
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1 text-xs text-[#53645F]">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#35B6A4]" />
                  <span>Guest discovery with zero registration required</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#35B6A4]" />
                  <span>Aggregate cohort analytics only — no fabricated odds</span>
                </span>
              </div>
            </div>

            {/* Right Column: Clean Layered Live Platform Snapshot */}
            <div className="lg:col-span-5 animate-fade-up-delay-1">
              <div className="bg-white border border-[#DCEAE5] rounded-2xl p-6 shadow-[0_14px_38px_-16px_rgba(29,43,39,0.12)] space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-semibold text-[#1B7A6D]">
                      Live Platform Catalog
                    </div>
                    <div className="font-display text-lg font-bold text-[#1D2B27] mt-0.5">
                      Opportunity &amp; Cohort Snapshot
                    </div>
                  </div>
                  <svg
                    width="64"
                    height="36"
                    viewBox="0 0 64 36"
                    fill="none"
                    aria-hidden="true"
                    className="shrink-0"
                  >
                    <path
                      d="M4 30C14 27 20 15 31 17C42 19 48 8 60 6"
                      stroke="#35B6A4"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                    />
                    <path
                      d="M4 30C14 27 20 15 31 17C42 19 48 8 60 6V34H4V30Z"
                      fill="#E8F7F3"
                    />
                    <circle cx="31" cy="17" r="3.5" fill="#A9E5DA" stroke="#1B7A6D" strokeWidth="1.5" />
                    <circle cx="60" cy="6" r="3.5" fill="#35B6A4" />
                  </svg>
                </div>

                {/* Hairline-divided KPI row (single card surface, no nested card boxes) */}
                <div className="grid grid-cols-2 divide-x divide-[#E8F2EE] border-y border-[#E8F2EE] py-4">
                  <div className="pr-4">
                    <div className="text-xs text-[#53645F]">Published Roles</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#1D2B27]">
                      {stats.publishedOpportunities ?? '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#53645F]">
                      {stats.indiaOpportunities ?? 0} India · {stats.internationalOpportunities ?? 0} Global
                    </div>
                  </div>

                  <div className="pl-4">
                    <div className="text-xs text-[#53645F]">Selection Datasets</div>
                    <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#1D2B27]">
                      {stats.analyticsBackedOpportunities ?? '—'}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#53645F]">
                      Aggregate cohort insights
                    </div>
                  </div>
                </div>

                {/* Upcoming Deadlines List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1D2B27] inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#1B7A6D]" />
                      <span>Upcoming Application Deadlines</span>
                    </span>
                    <Link
                      to="/explore?sort=deadline"
                      className="text-[#1B7A6D] font-medium hover:underline"
                    >
                      See all
                    </Link>
                  </div>

                  {upcomingDeadlines.length > 0 ? (
                    <ul className="divide-y divide-[#EDF4F1] text-xs">
                      {upcomingDeadlines.map((item) => {
                        const left = daysUntil(item.applicationDeadline);
                        const placeLabel = item.location || item.country;
                        return (
                          <li key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                            <Link
                              to={`/opportunities/${item.slug}`}
                              className="flex items-center justify-between gap-3 group"
                            >
                              <div className="min-w-0">
                                <div className="font-medium text-[#1D2B27] group-hover:text-[#1B7A6D] truncate transition-colors">
                                  {item.title}
                                </div>
                                <div className="text-[11px] text-[#53645F] truncate">
                                  {[item.company?.name, placeLabel].filter(Boolean).join(' · ')}
                                </div>
                              </div>
                              <span className="font-mono tabular-nums text-[#1B7A6D] font-medium shrink-0">
                                {formatDate(item.applicationDeadline, { utcDateOnly: true })}
                                {left !== null && left >= 0 ? ` · ${left}d` : ''}
                              </span>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <p className="text-xs text-[#53645F]">
                      Explore published internships and graduate openings in the catalog.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Platform Capabilities: Asymmetric Bento */}
        <section
          ref={capabilitiesRef}
          className={`max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-18 space-y-8 reveal-section ${
            capabilitiesVisible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
              Three focused workflows built around evidence and clarity
            </h2>
            <p className="text-sm sm:text-base text-[#53645F] leading-relaxed">
              Go4it keeps published eligibility criteria, aggregate cohort history, and personal profile alignment clearly separated—never inventing probabilities or hiding source gaps.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* 01. Opportunity Discovery */}
            <div className="lg:col-span-6 bg-[#E8F7F3] border border-[#A9E5DA] rounded-2xl p-7 flex flex-col justify-between gap-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_-14px_rgba(27,122,109,0.2)]">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#1B7A6D]">
                  <span>01. Opportunity Discovery</span>
                  <Compass className="w-4 h-4" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#1D2B27]">
                  Filter internships &amp; full-time openings across India and worldwide
                </h3>
                <p className="text-sm text-[#53645F] leading-relaxed">
                  Search by academic year, degree, graduation cohort, work mode, technical skills, and upcoming deadlines. Compare two opportunities side by side across compensation, stages, and criteria before committing your time.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[#A9E5DA]/70 text-xs font-semibold">
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-1.5 text-[#1B7A6D] hover:underline"
                >
                  <span>Browse Opportunities</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-1 text-[#1D2B27] hover:text-[#1B7A6D]"
                >
                  <GitCompare className="w-3.5 h-3.5" />
                  <span>Compare Roles</span>
                </Link>
              </div>
            </div>

            {/* 02. Selection Intelligence */}
            <div className="lg:col-span-6 bg-white border border-[#DCEAE5] rounded-2xl p-7 flex flex-col justify-between gap-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#35B6A4] hover:shadow-[0_12px_28px_-14px_rgba(29,43,39,0.12)]">
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold text-[#1B7A6D]">
                  <span>02. Selection Intelligence</span>
                  <BarChart3 className="w-4 h-4" />
                </div>
                <h3 className="font-display text-xl font-bold text-[#1D2B27]">
                  Explore aggregate hiring patterns from documented cohorts
                </h3>
                <p className="text-sm text-[#53645F] leading-relaxed">
                  Inspect degree distributions, commonly observed technical skills, academic standing breakdowns, and source limitations for cohorts with documented records. Individual profiles are never shown and probabilities are never fabricated.
                </p>
              </div>
              <div className="pt-3 border-t border-[#EDF4F1] text-xs font-semibold">
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-1.5 text-[#1B7A6D] hover:underline"
                >
                  <span>Explore Selection Intelligence</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* 03. Career Analysis + Workspace Tracking */}
            <div className="lg:col-span-12 bg-white border border-[#DCEAE5] rounded-2xl p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center transition-all duration-300 hover:-translate-y-1 hover:border-[#35B6A4] hover:shadow-[0_12px_28px_-14px_rgba(29,43,39,0.12)]">
              <div className="lg:col-span-8 space-y-3">
                <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B7A6D]">
                  <Sparkles className="w-4 h-4" />
                  <span>03. Career Analysis &amp; Application Workspace</span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#1D2B27]">
                  Check qualitative alignment and keep every deadline on your radar
                </h3>
                <p className="text-sm text-[#53645F] leading-relaxed">
                  Evaluate whether each role is a Strong Match or Not a Strong Match against your degree, graduation year, CGPA, and technical skills—with clear explanations distinguishing true mismatches from unspecified criteria. Save roles, sort by approaching deadlines, track applications starting at Planned, and configure customizable 0–30 day reminders.
                </p>
              </div>
              <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col gap-3">
                <Link
                  to="/analysis"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Try Career Analysis</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/auth"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#1D2B27] bg-[#F7FAF9] border border-[#DCEAE5] hover:border-[#35B6A4] rounded-lg transition-colors whitespace-nowrap"
                >
                  <Bell className="w-4 h-4 text-[#1B7A6D]" />
                  <span>Create Student Account</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Glimpse / Grasp / Grow Workflow Explorer */}
        <section
          ref={workflowRef}
          className={`border-y border-[#E1ECE8] bg-white reveal-section ${
            workflowVisible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-semibold text-[#1B7A6D]">
                Glimpse · Grasp · Grow
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
                A calm, transparent rhythm from discovery to application
              </h2>
              <p className="text-sm text-[#53645F] leading-relaxed">
                Switch through each stage to see how Go4it turns fragmented career listings and placement history into structured decisions.
              </p>

              <div className="flex flex-wrap gap-2 pt-1" role="tablist" aria-label="Platform workflow stages">
                {PREVIEW_STEPS.map((step, index) => {
                  const isActive = step.id === activePreview;
                  return (
                    <button
                      key={step.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setActivePreview(step.id)}
                      className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-all duration-200 cursor-pointer ${
                        isActive
                          ? 'bg-[#35B6A4] text-white border-[#35B6A4]'
                          : 'bg-[#F7FAF9] text-[#53645F] border-[#DCEAE5] hover:border-[#35B6A4] hover:text-[#1D2B27]'
                      }`}
                    >
                      0{index + 1}. {step.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-7">
              <div
                key={currentStep.id}
                className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-2xl p-7 space-y-5 animate-fade-up"
              >
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-semibold text-[#1B7A6D]">
                    Stage: {currentStep.label}
                  </span>
                  <span className="text-xs font-mono text-[#53645F]">
                    Go4it Intelligence
                  </span>
                </div>
                <h3 className="font-display text-xl font-bold text-[#1D2B27]">
                  {currentStep.title}
                </h3>
                <p className="text-sm text-[#53645F] leading-relaxed">
                  {currentStep.detail}
                </p>
                <ul className="space-y-2.5 pt-2 border-t border-[#E1ECE8] text-xs sm:text-sm text-[#1D2B27]">
                  {currentStep.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#35B6A4] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Student vs Guest Access Summary */}
        <section
          ref={accessRef}
          className={`bg-[#F7FAF9] reveal-section ${accessVisible ? 'is-visible' : ''}`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-12 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white border border-[#DCEAE5] rounded-2xl p-6 space-y-2 transition-colors hover:border-[#A9E5DA]">
              <h3 className="font-display text-lg font-bold text-[#1D2B27]">
                Explore immediately as a guest
              </h3>
              <p className="text-sm text-[#53645F] leading-relaxed">
                Search published roles, inspect opportunity details, compare two listings side by side, and view aggregate selection intelligence without registering.
              </p>
            </div>
            <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-2xl p-6 space-y-2 transition-colors hover:border-[#35B6A4]">
              <h3 className="font-display text-lg font-bold text-[#1D2B27]">
                Unlock personal tracking with a student account
              </h3>
              <p className="text-sm text-[#53645F] leading-relaxed">
                Sign in or register as a student to bookmark roles, sort saved opportunities by deadline, configure 0–30 day reminders, and track your applications across every stage.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-[#E1ECE8] bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#53645F]">
          <div className="flex items-center gap-2">
            <BrandMark size={20} />
            <span className="font-display font-semibold text-[#1D2B27]">Go4it</span>
            <span aria-hidden="true">·</span>
            <span>Glimpse. Grasp. Grow.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/explore" className="hover:text-[#1D2B27]">Opportunities</Link>
            <Link to="/analytics" className="hover:text-[#1D2B27]">Selection Intelligence</Link>
            <Link to="/analysis" className="hover:text-[#1D2B27]">Career Analysis</Link>
            <Link to="/auth" className="hover:text-[#1D2B27]">Login / Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
