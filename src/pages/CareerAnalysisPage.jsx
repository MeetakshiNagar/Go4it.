import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, FileUp, Plus, Sparkles, X, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, formatDate, formatOpportunityType, formatWorkMode } from '../services/api.js';
import SignInPromptModal from '../components/SignInPromptModal.jsx';

const emptyProfile = {
  academicYear: '3rd Year',
  degree: 'B.Tech',
  branch: 'Computer Science',
  college: '',
  graduationYear: 2028,
  cgpa: '',
  gradingScale: '10.0',
  experienceSummary: '',
  internshipsCount: 0,
  projectsSummary: '',
  achievements: '',
  codeforcesHandle: '',
  codeforcesRating: '',
  leetcodeHandle: '',
  leetcodeSolved: '',
  preferredRoles: [],
  preferredLocations: [],
  preferredWorkModes: [],
  careerGoals: '',
  resumeFileName: null,
  resumeUpdatedAt: null,
  skills: [],
};

export default function CareerAnalysisPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(emptyProfile);
  const [skillsCatalog, setSkillsCatalog] = useState([]);
  const [customSkill, setCustomSkill] = useState('');
  const [prefLocationInput, setPrefLocationInput] = useState('');
  const [prefRoleInput, setPrefRoleInput] = useState('');

  const [evaluations, setEvaluations] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);

  useEffect(() => {
    const init = async () => {
      try {
        if (user) {
          const data = await apiRequest('/api/profile');
          setProfile({
            ...emptyProfile,
            ...data.profile,
            cgpa: data.profile?.cgpa ?? '',
            graduationYear: data.profile?.graduationYear ?? '',
            codeforcesRating: data.profile?.codeforcesRating ?? '',
            leetcodeSolved: data.profile?.leetcodeSolved ?? '',
          });
          setSkillsCatalog(data.skillsCatalog || []);
          const analysis = await apiRequest('/api/profile/analyze', { method: 'POST', body: {} });
          setEvaluations(analysis.evaluations || []);
        } else {
          const skillsRes = await apiRequest('/api/profile/skills');
          setSkillsCatalog(skillsRes.skills || []);
          const analysis = await apiRequest('/api/profile/analyze', {
            method: 'POST',
            body: { profile: emptyProfile },
          });
          setEvaluations(analysis.evaluations || []);
        }
      } catch (err) {
        setError(err.message);
      }
    };
    init();
  }, [user?.id]);

  const toggleSkill = (skillName) => {
    setProfile((prev) => {
      const exists = prev.skills.some((s) => s.name.toLowerCase() === skillName.toLowerCase());
      if (exists) {
        return {
          ...prev,
          skills: prev.skills.filter((s) => s.name.toLowerCase() !== skillName.toLowerCase()),
        };
      }
      return {
        ...prev,
        skills: [...prev.skills, { name: skillName, proficiency: 'INTERMEDIATE' }],
      };
    });
  };

  const addCustomSkill = () => {
    const trimmed = customSkill.trim();
    if (!trimmed) return;
    if (!profile.skills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setProfile((prev) => ({
        ...prev,
        skills: [...prev.skills, { name: trimmed, proficiency: 'INTERMEDIATE' }],
      }));
    }
    setCustomSkill('');
  };

  const toggleWorkMode = (mode) => {
    setProfile((prev) => {
      const exists = prev.preferredWorkModes.includes(mode);
      return {
        ...prev,
        preferredWorkModes: exists
          ? prev.preferredWorkModes.filter((m) => m !== mode)
          : [...prev.preferredWorkModes, mode],
      };
    });
  };

  const addToken = (field, value, clearFn) => {
    const clean = value.trim();
    if (!clean) return;
    setProfile((prev) => {
      if (prev[field].includes(clean)) return prev;
      return { ...prev, [field]: [...prev[field], clean] };
    });
    clearFn('');
  };

  const removeToken = (field, value) => {
    setProfile((prev) => ({
      ...prev,
      [field]: prev[field].filter((v) => v !== value),
    }));
  };

  const normalizedPayload = () => ({
    ...profile,
    graduationYear: profile.graduationYear === '' ? null : Number(profile.graduationYear),
    cgpa: profile.cgpa === '' ? null : Number(profile.cgpa),
    internshipsCount: Number(profile.internshipsCount || 0),
    codeforcesRating: profile.codeforcesRating === '' ? null : Number(profile.codeforcesRating),
    leetcodeSolved: profile.leetcodeSolved === '' ? null : Number(profile.leetcodeSolved),
  });

  const handleSaveAndAnalyze = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    const payload = normalizedPayload();

    try {
      if (user) {
        setSaving(true);
        const saved = await apiRequest('/api/profile', {
          method: 'PUT',
          body: payload,
        });
        setProfile({
          ...emptyProfile,
          ...saved.profile,
          cgpa: saved.profile?.cgpa ?? '',
          graduationYear: saved.profile?.graduationYear ?? '',
          codeforcesRating: saved.profile?.codeforcesRating ?? '',
          leetcodeSolved: saved.profile?.leetcodeSolved ?? '',
        });
      }

      setAnalyzing(true);
      const analysis = await apiRequest('/api/profile/analyze', {
        method: 'POST',
        body: { profile: payload },
      });
      setEvaluations(analysis.evaluations || []);
      setFeedback(
        user
          ? 'Profile saved and career alignment updated across all published opportunities.'
          : 'Alignment evaluated below. Sign in to save your profile permanently.'
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
      setAnalyzing(false);
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setFeedback('');
    setUploadingResume(true);
    try {
      const formData = new FormData();
      formData.append('resume', file);
      const res = await apiRequest('/api/profile/resume', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      setProfile((prev) => ({
        ...prev,
        resumeFileName: res.profile.resumeFileName,
        resumeUpdatedAt: res.profile.resumeUpdatedAt,
      }));
      setFeedback(res.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingResume(false);
    }
  };

  const strongMatchesCount = evaluations.filter((e) => e.evaluation.result === 'Strong Match').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
            My Career Analysis
          </h2>
          <p className="text-sm text-[#53645F] mt-1">
            Enter your academic credentials, skills, and preferences to evaluate alignment. Results display strictly as Strong Match or Not a Strong Match with transparent reasoning.
          </p>
        </div>

        {!user && (
          <button
            type="button"
            onClick={() => setAuthPromptOpen(true)}
            className="px-4 py-2 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            Sign In to Save Profile
          </button>
        )}
      </div>

      {error && (
        <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-4 text-xs text-[#B42318]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-4 text-xs font-medium text-[#1B7A6D]">
          {feedback}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile Input Form */}
        <form
          onSubmit={handleSaveAndAnalyze}
          className="lg:col-span-5 bg-white border border-[#DCEAE5] rounded-2xl p-6 space-y-6"
        >
          <div className="space-y-4">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Academic Profile
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Academic Year</label>
                <select
                  value={profile.academicYear}
                  onChange={(e) => setProfile({ ...profile, academicYear: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                >
                  <option value="">Select year</option>
                  <option value="1st Year">1st Year</option>
                  <option value="2nd Year">2nd Year</option>
                  <option value="3rd Year">3rd Year</option>
                  <option value="Final Year">Final Year</option>
                  <option value="Masters Student">Masters Student</option>
                  <option value="Recent Graduate">Recent Graduate</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Graduation Year</label>
                <input
                  type="number"
                  min={2018}
                  max={2032}
                  value={profile.graduationYear}
                  onChange={(e) => setProfile({ ...profile, graduationYear: e.target.value })}
                  placeholder="2027"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Degree</label>
                <input
                  type="text"
                  value={profile.degree}
                  onChange={(e) => setProfile({ ...profile, degree: e.target.value })}
                  placeholder="B.Tech / M.Tech / B.S."
                  className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Branch / Major</label>
                <input
                  type="text"
                  value={profile.branch}
                  onChange={(e) => setProfile({ ...profile, branch: e.target.value })}
                  placeholder="Computer Science"
                  className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D2B27] mb-1">College / University</label>
              <input
                type="text"
                value={profile.college}
                onChange={(e) => setProfile({ ...profile, college: e.target.value })}
                placeholder="e.g., National Institute of Technology"
                className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">CGPA / Score</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  max="100"
                  value={profile.cgpa}
                  onChange={(e) => setProfile({ ...profile, cgpa: e.target.value })}
                  placeholder="8.40"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Grading Scale</label>
                <select
                  value={profile.gradingScale}
                  onChange={(e) => setProfile({ ...profile, gradingScale: e.target.value })}
                  className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                >
                  <option value="10.0">10.0 Scale</option>
                  <option value="4.0">4.0 Scale</option>
                  <option value="percentage">Percentage (100%)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Technical Skills */}
          <div className="space-y-3 pt-4 border-t border-[#EDF4F1]">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Technical Skills
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {skillsCatalog.map((sk) => {
                const selected = profile.skills.some(
                  (s) => s.name.toLowerCase() === sk.name.toLowerCase()
                );
                return (
                  <button
                    key={sk.id}
                    type="button"
                    onClick={() => toggleSkill(sk.name)}
                    className={`px-2.5 py-1 text-xs rounded-md border transition-colors cursor-pointer ${
                      selected
                        ? 'bg-[#35B6A4] border-[#35B6A4] text-white font-medium'
                        : 'bg-[#F7FAF9] border-[#DCEAE5] text-[#53645F] hover:border-[#35B6A4]'
                    }`}
                  >
                    {sk.name}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={customSkill}
                onChange={(e) => setCustomSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomSkill();
                  }
                }}
                placeholder="Add another skill..."
                className="flex-1 px-3 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
              />
              <button
                type="button"
                onClick={addCustomSkill}
                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium bg-[#E8F7F3] text-[#1B7A6D] rounded-lg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </div>

          {/* Experience, Projects & Competitive Programming */}
          <div className="space-y-3 pt-4 border-t border-[#EDF4F1]">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Experience, Projects & Coding Profiles
            </h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Prior Internships</label>
                <input
                  type="number"
                  min={0}
                  max={20}
                  value={profile.internshipsCount}
                  onChange={(e) => setProfile({ ...profile, internshipsCount: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Codeforces Rating</label>
                <input
                  type="number"
                  min={0}
                  max={4500}
                  value={profile.codeforcesRating}
                  onChange={(e) => setProfile({ ...profile, codeforcesRating: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">Codeforces Handle</label>
                <input
                  type="text"
                  value={profile.codeforcesHandle}
                  onChange={(e) => setProfile({ ...profile, codeforcesHandle: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1D2B27] mb-1">LeetCode Problems Solved</label>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  value={profile.leetcodeSolved}
                  onChange={(e) => setProfile({ ...profile, leetcodeSolved: e.target.value })}
                  placeholder="Optional"
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D2B27] mb-1">Previous Internships & Experience</label>
              <textarea
                rows={2}
                value={profile.experienceSummary}
                onChange={(e) => setProfile({ ...profile, experienceSummary: e.target.value })}
                placeholder="Summarize internships, research assistantships, or open-source work..."
                className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1D2B27] mb-1">Projects & Achievements</label>
              <textarea
                rows={2}
                value={profile.projectsSummary}
                onChange={(e) => setProfile({ ...profile, projectsSummary: e.target.value })}
                placeholder="Key engineering projects, hackathons, or publications..."
                className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
              />
            </div>
          </div>

          {/* Career Preferences */}
          <div className="space-y-3 pt-4 border-t border-[#EDF4F1]">
            <h3 className="font-display text-base font-semibold text-[#1D2B27]">
              Location & Work Mode Preferences
            </h3>

            <div className="flex flex-wrap gap-2">
              {['ONSITE', 'HYBRID', 'REMOTE'].map((mode) => {
                const active = profile.preferredWorkModes.includes(mode);
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => toggleWorkMode(mode)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg border cursor-pointer ${
                      active
                        ? 'bg-[#E8F7F3] border-[#35B6A4] text-[#1B7A6D]'
                        : 'bg-white border-[#DCEAE5] text-[#53645F]'
                    }`}
                  >
                    {formatWorkMode(mode)}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prefLocationInput}
                  onChange={(e) => setPrefLocationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addToken('preferredLocations', prefLocationInput, setPrefLocationInput);
                    }
                  }}
                  placeholder="Add preferred location (e.g., India, Bengaluru, Remote)..."
                  className="flex-1 px-3 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
                <button
                  type="button"
                  onClick={() => addToken('preferredLocations', prefLocationInput, setPrefLocationInput)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#E8F7F3] text-[#1B7A6D] rounded-lg cursor-pointer"
                >
                  Add
                </button>
              </div>
              {profile.preferredLocations.length > 0 && (
                <div className="flex flex-wrap gap-2 text-xs text-[#1D2B27]">
                  {profile.preferredLocations.map((loc) => (
                    <span key={loc} className="inline-flex items-center gap-1 bg-[#F7FAF9] border border-[#DCEAE5] px-2 py-0.5 rounded">
                      {loc}
                      <button
                        type="button"
                        onClick={() => removeToken('preferredLocations', loc)}
                        aria-label={`Remove ${loc}`}
                        className="text-[#53645F] hover:text-[#1D2B27] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={prefRoleInput}
                  onChange={(e) => setPrefRoleInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addToken('preferredRoles', prefRoleInput, setPrefRoleInput);
                    }
                  }}
                  placeholder="Add target role (e.g., Backend, Machine Learning)..."
                  className="flex-1 px-3 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg text-[#1D2B27]"
                />
                <button
                  type="button"
                  onClick={() => addToken('preferredRoles', prefRoleInput, setPrefRoleInput)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#E8F7F3] text-[#1B7A6D] rounded-lg cursor-pointer"
                >
                  Add
                </button>
              </div>
              {profile.preferredRoles.length > 0 && (
                <div className="flex flex-wrap gap-2 text-xs text-[#1D2B27]">
                  {profile.preferredRoles.map((role) => (
                    <span key={role} className="inline-flex items-center gap-1 bg-[#F7FAF9] border border-[#DCEAE5] px-2 py-0.5 rounded">
                      {role}
                      <button
                        type="button"
                        onClick={() => removeToken('preferredRoles', role)}
                        aria-label={`Remove ${role}`}
                        className="text-[#53645F] hover:text-[#1D2B27] cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Resume Upload Section */}
          <div className="space-y-2 pt-4 border-t border-[#EDF4F1]">
            <h3 className="font-display text-sm font-semibold text-[#1D2B27]">
              Resume Upload (Optional)
            </h3>
            <p className="text-xs text-[#53645F]">
              Manual profile entry works independently. Automated resume parsing will be added in a future phase; uploaded files are stored privately for your account.
            </p>
            {user ? (
              <div className="flex flex-col gap-2">
                <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-[#1D2B27] bg-[#F7FAF9] border border-dashed border-[#35B6A4] rounded-lg hover:bg-[#E8F7F3] cursor-pointer">
                  <FileUp className="w-4 h-4 text-[#1B7A6D]" />
                  <span>{uploadingResume ? 'Uploading...' : 'Attach PDF or DOCX (Max 5 MB)'}</span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={handleResumeUpload}
                    className="hidden"
                  />
                </label>
                {profile.resumeFileName && (
                  <div className="text-xs text-[#1B7A6D]">
                    Stored file: <strong>{profile.resumeFileName}</strong> ({formatDate(profile.resumeUpdatedAt)})
                  </div>
                )}
              </div>
            ) : (
              <p className="text-xs text-[#1B7A6D]">
                Sign in to attach and store your resume file securely.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || analyzing}
            className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving
              ? 'Saving Profile...'
              : analyzing
              ? 'Evaluating Alignment...'
              : user
              ? 'Save Profile & Run Career Analysis'
              : 'Run Career Analysis'}
          </button>
        </form>

        {/* Alignment Evaluation Results */}
        <section className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#DCEAE5] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-[#1D2B27]">
                Opportunity Alignment Results
              </h3>
              <p className="text-xs text-[#53645F]">
                Showing deterministic alignment against official criteria — no selection probabilities or percentages.
              </p>
            </div>
            <div className="text-xs font-mono tabular-nums font-semibold text-[#1B7A6D] shrink-0">
              {strongMatchesCount} Strong Match · {evaluations.length - strongMatchesCount} Not a Strong Match
            </div>
          </div>

          <div className="space-y-3">
            {evaluations.map(({ opportunity, evaluation }) => {
              const isStrong = evaluation.result === 'Strong Match';
              const isExpanded = expandedId === opportunity.id;
              return (
                <article
                  key={opportunity.id}
                  className="bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#1B7A6D]">
                        {opportunity.company?.name}
                      </div>
                      <Link
                        to={`/opportunities/${opportunity.slug}`}
                        className="font-display text-base font-semibold text-[#1D2B27] hover:text-[#1B7A6D]"
                      >
                        {opportunity.title}
                      </Link>
                      <div className="mt-1 text-xs text-[#53645F]">
                        {[
                          formatOpportunityType(opportunity.opportunityType),
                          opportunity.location || opportunity.country,
                          formatWorkMode(opportunity.workMode),
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isStrong ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1B7A6D]" />
                      ) : (
                        <XCircle className="w-4 h-4 text-[#53645F]" />
                      )}
                      <span
                        className={`text-sm font-display font-bold whitespace-nowrap ${
                          isStrong ? 'text-[#1B7A6D]' : 'text-[#53645F]'
                        }`}
                      >
                        {evaluation.result}
                      </span>
                    </div>
                  </div>

                  <ul className="space-y-1 text-xs text-[#53645F]">
                    {evaluation.summaryReasons.map((reason, idx) => (
                      <li key={idx}>• {reason}</li>
                    ))}
                  </ul>

                  <div className="pt-2 flex items-center justify-between border-t border-[#EDF4F1]">
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : opportunity.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1B7A6D] hover:underline cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{isExpanded ? 'Hide Factor Breakdown' : 'Inspect Factor Breakdown'}</span>
                    </button>

                    <Link
                      to={`/opportunities/${opportunity.slug}`}
                      className="text-xs font-medium text-[#1D2B27] hover:text-[#1B7A6D]"
                    >
                      View Opportunity →
                    </Link>
                  </div>

                  {isExpanded && (
                    <div className="bg-[#F7FAF9] border border-[#E1ECE8] rounded-lg p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <div className="font-semibold text-[#1D2B27]">Academic Year</div>
                        <div className="text-[#53645F] mt-0.5">{evaluation.factors.academicYear.note}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#1D2B27]">Graduation Year</div>
                        <div className="text-[#53645F] mt-0.5">{evaluation.factors.graduationYear.note}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#1D2B27]">Degree & Branch</div>
                        <div className="text-[#53645F] mt-0.5">{evaluation.factors.degreeBranch.note}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#1D2B27]">CGPA Threshold</div>
                        <div className="text-[#53645F] mt-0.5">{evaluation.factors.cgpa.note}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#1D2B27]">Technical Skills</div>
                        <div className="text-[#53645F] mt-0.5">{evaluation.factors.skills.note}</div>
                      </div>
                      <div>
                        <div className="font-semibold text-[#1D2B27]">Location & Work Mode</div>
                        <div className="text-[#53645F] mt-0.5">{evaluation.factors.preferences.note}</div>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>

      <SignInPromptModal
        isOpen={authPromptOpen}
        onClose={() => setAuthPromptOpen(false)}
        actionDescription="save your career analysis profile and resume permanently"
        returnTo="/analysis"
      />
    </div>
  );
}
