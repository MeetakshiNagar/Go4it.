import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Heart,
  Menu,
  Search,
  X,
} from 'lucide-react';
import BrandMark from '../components/BrandMark.jsx';
import {
  AnalyticsPreviewIllustration,
  FeatureCardIcon,
  HeroCareerJourneyVisual,
} from '../components/LandingIllustrations.jsx';
import { apiRequest } from '../services/api.js';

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

const FEATURE_CARDS = [
  {
    kind: 'discover',
    title: 'Discover',
    description: 'Explore opportunities that match your goals.',
    to: '/explore',
  },
  {
    kind: 'understand',
    title: 'Understand',
    description: 'Get insights with real selection trends.',
    to: '/analytics',
  },
  {
    kind: 'focus',
    title: 'Focus',
    description: 'Track, compare and choose wisely.',
    to: '/compare',
  },
  {
    kind: 'grow',
    title: 'Grow',
    description: 'Invest your time in the right opportunities.',
    to: '/analysis',
  },
];

const JOURNEY_POINTS = [
  'Smart analytics & insights',
  'Personalized opportunity alignment',
  'Helpful reminders & encouragement',
];

export default function LandingPage() {
  const navigate = useNavigate();
  const [opportunities, setOpportunities] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [featuresRef, featuresVisible] = useScrollReveal();
  const [journeyRef, journeyVisible] = useScrollReveal();

  useEffect(() => {
    apiRequest('/api/opportunities')
      .then((res) => setOpportunities((res.opportunities || []).slice(0, 3)))
      .catch(() => setOpportunities([]));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    navigate(trimmed ? `/explore?q=${encodeURIComponent(trimmed)}` : '/explore');
  };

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
              Go<span className="text-[#35B6A4]">4it</span>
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
        <section className="relative overflow-hidden bg-gradient-to-br from-white via-[#F7FAF9] to-[#E8F7F3] border-b border-[#E1ECE8]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-20 w-[340px] h-[340px] rounded-full bg-[#E8F7F3]/75 animate-float-slow"
          />

          <div className="relative max-w-[1200px] mx-auto px-4 sm:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Copy + Search + CTAs + Philosophy */}
            <div className="lg:col-span-6 space-y-5">
              <div className="animate-fade-up">
                <h1
                  className="font-display font-bold text-[#1D2B27] tracking-tight leading-[1.08] text-balance"
                  style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.45rem)' }}
                >
                  <span className="block">Go4it —</span>
                  <span>
                    Glimpse. Grasp.{' '}
                    <span className="relative inline-block text-[#35B6A4]">
                      Grow.
                      <svg
                        viewBox="0 0 140 14"
                        fill="none"
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-0 w-full h-3"
                      >
                        <path
                          d="M3 10C42 3 98 3 137 8"
                          stroke="#35B6A4"
                          strokeWidth="3.5"
                          strokeLinecap="round"
                        />
                      </svg>
                    </span>
                  </span>
                </h1>
              </div>

              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1D2B27] tracking-tight animate-fade-up-delay-1 text-balance">
                Understand where your energy belongs.
              </h2>

              <p className="text-sm sm:text-base text-[#53645F] leading-relaxed max-w-xl animate-fade-up-delay-1">
                Discover opportunities that align with your goals, focus on the ones worth pursuing, and spend less time on unsuitable applications and more time building skills.
              </p>

              {/* Functional Opportunity Search Bar */}
              <form
                onSubmit={handleHeroSearch}
                className="bg-white border border-[#DCEAE5] focus-within:border-[#35B6A4] rounded-full p-1.5 pl-4 flex items-center gap-2 shadow-[0_10px_28px_-16px_rgba(29,43,39,0.18)] max-w-xl animate-fade-up-delay-2 transition-colors"
              >
                <Search className="w-4 h-4 text-[#53645F] shrink-0" aria-hidden="true" />
                <label htmlFor="landing-hero-search" className="sr-only">
                  Search internships, jobs or companies
                </label>
                <input
                  id="landing-hero-search"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search internships, jobs or companies..."
                  className="w-full bg-transparent text-sm text-[#1D2B27] placeholder:text-[#53645F]/75 focus:outline-none py-1.5"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs sm:text-sm font-semibold text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  Search
                </button>
              </form>

              {/* Prominent CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-0.5 animate-fade-up-delay-2">
                <Link
                  to="/auth"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <span>Login / Sign Up</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-[#1D2B27] bg-white hover:bg-[#E8F7F3] border border-[#A9E5DA] rounded-lg transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <Compass className="w-4 h-4 text-[#1B7A6D]" />
                  <span>Explore Without an Account</span>
                </Link>
              </div>

              {/* Expressive Core Philosophy Callout */}
              <div className="relative pt-1 max-w-xl animate-fade-up-delay-3">
                <div className="flex items-start gap-2.5">
                  <svg
                    viewBox="0 0 22 26"
                    fill="none"
                    aria-hidden="true"
                    className="w-5 h-6 shrink-0 mt-0.5"
                  >
                    <path d="M12 4L4 2M10 12L2 12M12 20L5 23" stroke="#F4B740" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                  <div>
                    <p className="font-display italic text-base sm:text-lg font-bold text-[#1B7A6D] leading-snug text-balance">
                      Less time chasing every opportunity. More time becoming ready for the right ones.
                    </p>
                    <svg
                      viewBox="0 0 360 12"
                      fill="none"
                      aria-hidden="true"
                      className="w-full max-w-[340px] h-2.5 mt-1"
                    >
                      <path
                        d="M3 8C110 2 245 2 356 7"
                        stroke="#A9E5DA"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                    </svg>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Illustrated Career Journey */}
            <div className="lg:col-span-6 animate-fade-up-delay-2">
              <HeroCareerJourneyVisual opportunities={opportunities} />
            </div>
          </div>
        </section>

        {/* 4-COLUMN FEATURE STRIP: DISCOVER · UNDERSTAND · FOCUS · GROW */}
        <section
          ref={featuresRef}
          className={`max-w-[1200px] mx-auto px-4 sm:px-8 pt-10 pb-6 reveal-section ${
            featuresVisible ? 'is-visible' : ''
          }`}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {FEATURE_CARDS.map((card) => (
              <Link
                key={card.title}
                to={card.to}
                className="group bg-[#E8F7F3] hover:bg-[#DCF3ED] border border-[#A9E5DA]/60 hover:border-[#35B6A4] rounded-2xl p-6 text-center space-y-3 transition-all duration-200 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-[#35B6A4]"
              >
                <div className="pt-1 transition-transform duration-200 group-hover:scale-105">
                  <FeatureCardIcon kind={card.kind} />
                </div>
                <h3 className="font-display text-lg font-bold text-[#1D2B27]">
                  {card.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#53645F] leading-relaxed max-w-[22ch] mx-auto">
                  {card.description}
                </p>
              </Link>
            ))}
          </div>
        </section>

        {/* BOTTOM ASYMMETRIC SPLIT: POWERED BY GO4IT + ENCOURAGEMENT CARD */}
        <section
          ref={journeyRef}
          className={`max-w-[1200px] mx-auto px-4 sm:px-8 pt-4 pb-12 reveal-section ${
            journeyVisible ? 'is-visible' : ''
          }`}
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left 8 Columns: Your Career Journey, Powered by Go4it */}
            <div className="lg:col-span-8 bg-[#E8F7F3] border border-[#A9E5DA]/60 rounded-3xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 space-y-4">
                <h2 className="font-display text-2xl sm:text-[26px] font-bold text-[#1D2B27] leading-tight text-balance">
                  Your Career Journey, Powered by Go<span className="text-[#35B6A4]">4</span>it
                </h2>

                <ul className="space-y-2.5 text-sm text-[#1D2B27]">
                  {JOURNEY_POINTS.map((point) => (
                    <li key={point} className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#35B6A4] shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-1 flex flex-wrap items-center gap-4 text-xs font-semibold">
                  <Link
                    to="/analytics"
                    className="inline-flex items-center gap-1.5 text-[#1B7A6D] hover:underline"
                  >
                    <span>Explore Selection Intelligence</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/analysis"
                    className="text-[#1D2B27] hover:text-[#1B7A6D] hover:underline"
                  >
                    Open Career Analysis
                  </Link>
                </div>
              </div>

              <div className="md:col-span-6">
                <AnalyticsPreviewIllustration />
              </div>
            </div>

            {/* Right 4 Columns: You're not alone on this journey! */}
            <div className="lg:col-span-4 bg-[#E8F7F3] border border-[#A9E5DA]/60 rounded-3xl p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-4 relative overflow-hidden">
              <div
                aria-hidden="true"
                className="w-11 h-11 rounded-full bg-[#35B6A4] text-white inline-flex items-center justify-center shadow-sm"
              >
                <Heart className="w-5 h-5 fill-current" />
              </div>

              <div className="space-y-1.5">
                <p className="font-display italic text-xl font-bold text-[#1B7A6D] leading-snug text-balance">
                  You&apos;re not alone on this journey!
                </p>
                <svg
                  viewBox="0 0 220 12"
                  fill="none"
                  aria-hidden="true"
                  className="w-48 h-2.5 mx-auto"
                >
                  <path
                    d="M4 8C65 2 150 2 216 7"
                    stroke="#35B6A4"
                    strokeOpacity="0.65"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <p className="text-xs text-[#53645F] leading-relaxed max-w-[30ch]">
                Browse freely without an account, or sign in to save roles, configure 0–30 day reminders, and track your growth steadily.
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                <Link
                  to="/auth"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors whitespace-nowrap"
                >
                  Create Free Account
                </Link>
                <Link
                  to="/explore"
                  className="px-4 py-2 text-xs font-medium text-[#1D2B27] bg-white border border-[#A9E5DA] hover:border-[#35B6A4] rounded-lg transition-colors whitespace-nowrap"
                >
                  Browse as Guest
                </Link>
              </div>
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
            <Link to="/compare" className="hover:text-[#1D2B27]">Compare</Link>
            <Link to="/auth" className="hover:text-[#1D2B27]">Login / Sign Up</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
