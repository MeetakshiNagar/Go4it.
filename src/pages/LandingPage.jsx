import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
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
import {
  DiscoverIllustration,
  FocusIllustration,
  GrowIllustration,
  HeroCareerJourneyVisual,
  UnderstandIllustration,
} from '../components/LandingIllustrations.jsx';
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
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);

  return [ref, visible];
}

const GROW_PILLARS = [
  {
    id: 'glimpse',
    label: 'Glimpse',
    title: 'Spot openings worth your attention',
    summary:
      'Skip endless scrolling across vague boards. Filter internships and full-time roles by degree, academic year, work mode, and real deadlines.',
    points: [
      'Direct links to official application pages',
      'Clear distinction between documented and sample listings',
    ],
  },
  {
    id: 'grasp',
    label: 'Grasp',
    title: 'Learn from documented selection patterns',
    summary:
      'Review aggregate cohort trends—skills, degree backgrounds, and academic standing—so you know what preparation matters without chasing myths.',
    points: [
      'Aggregate cohort statistics only — individual profiles stay private',
      'Unavailable data is never estimated or disguised as fact',
    ],
  },
  {
    id: 'grow',
    label: 'Grow',
    title: 'Build readiness for stronger opportunities',
    summary:
      'Use personal Career Analysis to uncover true skill gaps, bookmark roles, track stages starting at Planned, and set calm 0–30 day reminders.',
    points: [
      'Qualitative Strong Match / Not a Strong Match alignment feedback',
      'Customizable 0–30 day deadline reminders so you stay prepared',
    ],
  },
];

export default function LandingPage() {
  const [summary, setSummary] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activePillar, setActivePillar] = useState('glimpse');

  const [discoverRef, discoverVisible] = useScrollReveal();
  const [understandRef, understandVisible] = useScrollReveal();
  const [focusRef, focusVisible] = useScrollReveal();
  const [growRef, growVisible] = useScrollReveal();
  const [closingRef, closingVisible] = useScrollReveal();

  useEffect(() => {
    apiRequest('/api/opportunities/dashboard')
      .then((res) => setSummary(res))
      .catch(() => setSummary(null));
  }, []);

  const stats = summary?.stats || {};
  const upcomingDeadlines = summary?.upcomingDeadlines?.slice(0, 3) || [];
  const currentPillar = GROW_PILLARS.find((p) => p.id === activePillar) || GROW_PILLARS[0];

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
        {/* HERO SECTION */}
        <section className="relative overflow-hidden border-b border-[#E1ECE8] bg-gradient-to-b from-white via-[#F7FAF9] to-[#E8F7F3]/70">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 -right-24 w-[440px] h-[440px] rounded-full bg-[#E8F7F3] opacity-90 animate-float-slow"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-8 w-[260px] h-[260px] rounded-full bg-[#A9E5DA]/30 animate-float-reverse"
          />

          <div className="relative max-w-[1200px] mx-auto px-4 sm:px-8 py-12 sm:py-18 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#1B7A6D] animate-fade-up">
                <BrandMark size={24} />
                <span>Go4it — Glimpse. Grasp. Grow.</span>
              </div>

              <h1
                className="font-display font-bold text-[#1D2B27] tracking-tight text-balance leading-[1.08] animate-fade-up-delay-1"
                style={{ fontSize: 'clamp(2.25rem, 4.3vw, 3.6rem)' }}
              >
                Understand where your energy belongs.
              </h1>

              <p className="text-base sm:text-lg text-[#53645F] leading-relaxed max-w-xl animate-fade-up-delay-1">
                Discover opportunities that align with your goals, focus on the ones worth pursuing, and spend less time on unsuitable applications and more time building skills.
              </p>

              {/* Central Philosophy Statement */}
              <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-2xl px-5 py-4 animate-fade-up-delay-2">
                <p className="font-display text-base sm:text-lg font-bold text-[#1D2B27] leading-snug text-balance">
                  &ldquo;Less time chasing every opportunity. More time becoming ready for the right ones.&rdquo;
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3.5 pt-1 animate-fade-up-delay-3">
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

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#53645F] animate-fade-up-delay-3">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#35B6A4]" />
                  <span>Browse freely as a guest</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#35B6A4]" />
                  <span>No fabricated odds or hidden candidate profiles</span>
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 animate-fade-up-delay-2">
              <HeroCareerJourneyVisual stats={stats} upcomingDeadlines={upcomingDeadlines} />
            </div>
          </div>
        </section>

        {/* SECTION 1: DISCOVER */}
        <section
          ref={discoverRef}
          className={`bg-white border-b border-[#E1ECE8] reveal-section ${
            discoverVisible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-18 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <DiscoverIllustration />
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <div className="text-xs font-semibold text-[#1B7A6D]">
                01. Discover
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
                Find internships and jobs that align with your goals and preferences
              </h2>
              <p className="text-sm sm:text-base text-[#53645F] leading-relaxed">
                Explore roles across India and worldwide with clear academic year, degree, work mode, and skill criteria. Every opportunity links directly to its official page and separates documented requirements from sample data.
              </p>

              {upcomingDeadlines.length > 0 && (
                <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#1D2B27] inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#1B7A6D]" />
                      <span>Upcoming Deadlines in Catalog</span>
                    </span>
                    <Link
                      to="/explore?sort=deadline"
                      className="font-medium text-[#1B7A6D] hover:underline"
                    >
                      View all
                    </Link>
                  </div>
                  <ul className="divide-y divide-[#E6F0EC] text-xs">
                    {upcomingDeadlines.map((item) => {
                      const left = daysUntil(item.applicationDeadline);
                      const place = item.location || item.country;
                      return (
                        <li key={item.id} className="py-2 first:pt-0 last:pb-0">
                          <Link
                            to={`/opportunities/${item.slug}`}
                            className="flex items-center justify-between gap-3 group"
                          >
                            <span className="font-medium text-[#1D2B27] group-hover:text-[#1B7A6D] truncate transition-colors">
                              {item.title}
                              {place ? ` · ${place}` : ''}
                            </span>
                            <span className="font-mono tabular-nums text-[#1B7A6D] shrink-0">
                              {formatDate(item.applicationDeadline, { utcDateOnly: true })}
                              {left !== null && left >= 0 ? ` · ${left}d` : ''}
                            </span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}

              <div>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B7A6D] hover:underline"
                >
                  <span>Browse Opportunities</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: UNDERSTAND */}
        <section
          ref={understandRef}
          className={`bg-[#F7FAF9] border-b border-[#E1ECE8] reveal-section ${
            understandVisible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-18 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B7A6D]">
                <BarChart3 className="w-4 h-4" />
                <span>02. Understand</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
                Explore selection intelligence from publicly documented hiring patterns
              </h2>
              <p className="text-sm sm:text-base text-[#53645F] leading-relaxed">
                See how previous cohorts align across degrees, academic standing, and commonly observed technical skills. Go4it displays aggregate cohort analytics only—individual candidate profiles are never shown and selection probabilities are never fabricated.
              </p>
              <div>
                <Link
                  to="/analytics"
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[#1B7A6D] hover:underline"
                >
                  <span>Explore Selection Intelligence</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <UnderstandIllustration />
            </div>
          </div>
        </section>

        {/* SECTION 3: FOCUS */}
        <section
          ref={focusRef}
          className={`bg-[#E8F7F3]/70 border-b border-[#A9E5DA]/70 reveal-section ${
            focusVisible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-18 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 order-2 lg:order-1">
              <FocusIllustration />
            </div>

            <div className="lg:col-span-6 order-1 lg:order-2 space-y-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1B7A6D]">
                <GitCompare className="w-4 h-4" />
                <span>03. Focus</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
                Compare opportunities, check eligibility, and invest effort deliberately
              </h2>
              <p className="text-sm sm:text-base text-[#53645F] leading-relaxed">
                Place two roles side by side across compensation, stages, and deadlines, or run a transparent Career Analysis against your degree, graduation year, CGPA, and technical skills to distinguish genuine mismatches from unstated criteria.
              </p>
              <div className="flex flex-wrap items-center gap-5">
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors"
                >
                  <span>Compare Roles Side by Side</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/analysis"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D2B27] hover:text-[#1B7A6D]"
                >
                  <Sparkles className="w-4 h-4 text-[#1B7A6D]" />
                  <span>Check Career Analysis</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 4: GROW */}
        <section
          ref={growRef}
          className={`bg-white border-b border-[#E1ECE8] reveal-section ${
            growVisible ? 'is-visible' : ''
          }`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-18 space-y-10">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-6 space-y-5">
                <div className="text-xs font-semibold text-[#1B7A6D]">
                  04. Grow
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] text-balance">
                  Build skills, improve readiness, and prepare for stronger opportunities
                </h2>
                <p className="text-sm sm:text-base text-[#53645F] leading-relaxed">
                  Turn every exploration session into deliberate skill building. Save roles, sort your saved list by approaching deadlines, configure 0–30 day reminders, and track your pipeline calmly from Planned onward.
                </p>

                <div
                  className="flex flex-wrap gap-2 pt-1"
                  role="tablist"
                  aria-label="Go4it workflow stages"
                >
                  {GROW_PILLARS.map((pillar, idx) => {
                    const isActive = pillar.id === activePillar;
                    return (
                      <button
                        key={pillar.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        onClick={() => setActivePillar(pillar.id)}
                        className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-all duration-200 cursor-pointer ${
                          isActive
                            ? 'bg-[#35B6A4] text-white border-[#35B6A4]'
                            : 'bg-[#F7FAF9] text-[#53645F] border-[#DCEAE5] hover:border-[#35B6A4] hover:text-[#1D2B27]'
                        }`}
                      >
                        0{idx + 1}. {pillar.label}
                      </button>
                    );
                  })}
                </div>

                <div
                  key={currentPillar.id}
                  className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-5 space-y-2.5 animate-fade-up"
                >
                  <div className="text-sm font-bold text-[#1D2B27]">{currentPillar.title}</div>
                  <p className="text-xs sm:text-sm text-[#53645F] leading-relaxed">
                    {currentPillar.summary}
                  </p>
                  <ul className="space-y-1.5 pt-1 text-xs text-[#1D2B27]">
                    {currentPillar.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#35B6A4] shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="lg:col-span-6 space-y-5">
                <GrowIllustration />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="bg-white border border-[#DCEAE5] rounded-xl p-4 space-y-1.5">
                    <div className="font-bold text-[#1D2B27]">Guest Exploration</div>
                    <p className="text-[#53645F] leading-relaxed">
                      Search roles, inspect details, compare two opportunities, and explore aggregate selection intelligence right away.
                    </p>
                  </div>
                  <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-4 space-y-1.5">
                    <div className="font-bold text-[#1D2B27]">Student Account</div>
                    <p className="text-[#53645F] leading-relaxed">
                      Save roles, sort by approaching deadlines, set 0–30 day reminders, and track your application status.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CLOSING CTA */}
        <section
          ref={closingRef}
          className={`bg-[#E8F7F3] reveal-section ${closingVisible ? 'is-visible' : ''}`}
        >
          <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-14 sm:py-16 text-center space-y-5">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#1B7A6D]">
              <BrandMark size={20} />
              <span>Go4it — Glimpse. Grasp. Grow.</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1D2B27] max-w-2xl mx-auto text-balance">
              Ready to invest your energy where it counts?
            </h2>
            <p className="text-sm sm:text-base text-[#53645F] max-w-xl mx-auto leading-relaxed">
              Explore live opportunities with transparent eligibility today, or create a student account to save roles, track applications, and stay ahead of every deadline.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
              <Link
                to="/explore"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-all duration-200 hover:-translate-y-0.5"
              >
                <Compass className="w-4 h-4" />
                <span>Explore Opportunities</span>
              </Link>
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#1D2B27] bg-white hover:bg-[#F7FAF9] border border-[#A9E5DA] rounded-lg transition-all duration-200 hover:-translate-y-0.5"
              >
                <span>Create Free Student Account</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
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
