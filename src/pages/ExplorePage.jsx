import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { GitCompare, RotateCcw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest } from '../services/api.js';
import OpportunityCard from '../components/OpportunityCard.jsx';
import SignInPromptModal from '../components/SignInPromptModal.jsx';

export default function ExplorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialSort = ['newest', 'deadline', 'relevance'].includes(searchParams.get('sort'))
    ? searchParams.get('sort')
    : 'newest';

  const [opportunities, setOpportunities] = useState([]);
  const [availableSkills, setAvailableSkills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareIds, setCompareIds] = useState([]);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);

  const [filters, setFilters] = useState({
    q: initialQ,
    type: '',
    region: '',
    workMode: '',
    academicYear: '',
    degree: '',
    graduationYear: '',
    skill: '',
    sort: initialSort,
  });

  useEffect(() => {
    const paramQ = searchParams.get('q') || '';
    const paramSort = ['newest', 'deadline', 'relevance'].includes(searchParams.get('sort'))
      ? searchParams.get('sort')
      : null;
    setFilters((prev) => {
      const nextSort = paramSort || prev.sort;
      if (prev.q === paramQ && prev.sort === nextSort) return prev;
      return { ...prev, q: paramQ, sort: nextSort };
    });
  }, [searchParams]);

  const fetchOpportunities = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      Object.entries(filters).forEach(([k, v]) => {
        if (v) params.set(k, v);
      });
      const data = await apiRequest(`/api/opportunities?${params.toString()}`);
      setOpportunities(data.opportunities || []);
      setAvailableSkills(data.availableSkills || []);
    } catch (err) {
      setError(err.message || 'Failed to load opportunities.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOpportunities();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchOpportunities]);

  const handleToggleSave = async (opp) => {
    if (!user) {
      setAuthPromptOpen(true);
      return;
    }
    try {
      if (opp.isSaved) {
        await apiRequest(`/api/workspace/saved/${opp.id}`, { method: 'DELETE' });
      } else {
        await apiRequest(`/api/workspace/saved/${opp.id}`, { method: 'POST' });
      }
      setOpportunities((prev) =>
        prev.map((item) => (item.id === opp.id ? { ...item, isSaved: !opp.isSaved } : item))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleCompare = (id) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const resetFilters = () => {
    setFilters({
      q: '',
      type: '',
      region: '',
      workMode: '',
      academicYear: '',
      degree: '',
      graduationYear: '',
      skill: '',
      sort: 'newest',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
            Explore Global Opportunities
          </h2>
          <p className="text-sm text-[#53645F] mt-1">
            Filter internships and full-time roles across India and international hubs.
          </p>
        </div>

        <div className="text-xs font-mono tabular-nums text-[#53645F]">
          Showing {opportunities.length} published {opportunities.length === 1 ? 'role' : 'roles'}
        </div>
      </div>

      {/* Search and Filter Bar */}
      <section className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-[#53645F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filters.q}
              onChange={(e) => setFilters({ ...filters, q: e.target.value })}
              placeholder="Search company, role, keyword, or city..."
              className="w-full pl-10 pr-3.5 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by opportunity type"
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
            >
              <option value="">All Types</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="FULL_TIME">Full-Time</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by location region"
              value={filters.region}
              onChange={(e) => setFilters({ ...filters, region: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
            >
              <option value="">All Regions</option>
              <option value="INDIA">India</option>
              <option value="INTERNATIONAL">International</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Sort opportunities"
              value={filters.sort}
              onChange={(e) => setFilters({ ...filters, sort: e.target.value })}
              className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
            >
              <option value="newest">Sort: Newest Added</option>
              <option value="deadline">Sort: Closest Deadline</option>
              <option value="relevance">Sort: Profile Relevance</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-1">
          <select
            aria-label="Filter by work mode"
            value={filters.workMode}
            onChange={(e) => setFilters({ ...filters, workMode: e.target.value })}
            className="px-3 py-2 text-xs bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
          >
            <option value="">All Work Modes</option>
            <option value="ONSITE">On-site</option>
            <option value="HYBRID">Hybrid</option>
            <option value="REMOTE">Remote</option>
          </select>

          <select
            aria-label="Filter by academic year"
            value={filters.academicYear}
            onChange={(e) => setFilters({ ...filters, academicYear: e.target.value })}
            className="px-3 py-2 text-xs bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
          >
            <option value="">Any Academic Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="Final Year">Final Year</option>
            <option value="Masters">Masters Student</option>
            <option value="Recent Graduate">Recent Graduate</option>
          </select>

          <select
            aria-label="Filter by degree"
            value={filters.degree}
            onChange={(e) => setFilters({ ...filters, degree: e.target.value })}
            className="px-3 py-2 text-xs bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
          >
            <option value="">Any Degree</option>
            <option value="B.Tech">B.Tech</option>
            <option value="B.E.">B.E.</option>
            <option value="B.S.">B.S.</option>
            <option value="M.Tech">M.Tech</option>
            <option value="M.S.">M.S.</option>
            <option value="MCA">MCA</option>
          </select>

          <select
            aria-label="Filter by graduation year"
            value={filters.graduationYear}
            onChange={(e) => setFilters({ ...filters, graduationYear: e.target.value })}
            className="px-3 py-2 text-xs bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
          >
            <option value="">Any Grad Year</option>
            <option value="2026">2026</option>
            <option value="2027">2027</option>
            <option value="2028">2028</option>
            <option value="2029">2029</option>
          </select>

          <select
            aria-label="Filter by technical skill"
            value={filters.skill}
            onChange={(e) => setFilters({ ...filters, skill: e.target.value })}
            className="px-3 py-2 text-xs bg-white border border-[#DCEAE5] rounded-lg text-[#1D2B27] focus:outline-none focus:border-[#35B6A4]"
          >
            <option value="">Any Skill</option>
            {availableSkills.map((sk) => (
              <option key={sk.id} value={sk.name}>
                {sk.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#53645F] bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg hover:bg-[#E8F7F3] hover:text-[#1D2B27] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </section>

      {/* Active Comparison Bar */}
      {compareIds.length > 0 && (
        <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-[#1D2B27]">
            <span className="font-semibold">{compareIds.length} of 2</span> opportunities selected for side-by-side comparison.
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-medium text-[#53645F] hover:text-[#1D2B27] cursor-pointer"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => navigate(`/compare?ids=${compareIds.join(',')}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg transition-colors cursor-pointer"
            >
              <GitCompare className="w-3.5 h-3.5" />
              <span>Compare Now</span>
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-4 text-xs text-[#B42318]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-52 bg-white border border-[#DCEAE5] rounded-xl animate-pulse" />
          ))}
        </div>
      ) : opportunities.length === 0 ? (
        <div className="bg-white border border-[#DCEAE5] rounded-xl p-10 text-center space-y-3">
          <h3 className="font-display text-base font-semibold text-[#1D2B27]">
            No matching opportunities found
          </h3>
          <p className="text-sm text-[#53645F] max-w-md mx-auto">
            Try clearing one or more filters or broadening your location or academic year criteria.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {opportunities.map((opp) => (
            <OpportunityCard
              key={opp.id}
              opportunity={opp}
              onToggleSave={handleToggleSave}
              compareIds={compareIds}
              onToggleCompare={handleToggleCompare}
            />
          ))}
        </div>
      )}

      <SignInPromptModal
        isOpen={authPromptOpen}
        onClose={() => setAuthPromptOpen(false)}
        actionDescription="save opportunities to your workspace and configure deadline reminders"
        returnTo="/explore"
      />
    </div>
  );
}
