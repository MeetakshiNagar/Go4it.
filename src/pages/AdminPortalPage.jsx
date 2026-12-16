import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ExternalLink,
  FileSearch,
  Lock,
  RefreshCw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiRequest, formatDate, formatOpportunityType } from '../services/api.js';

const PROVENANCE_LABELS = {
  AI_RESEARCHED: 'AI-Researched (Source-Backed)',
  ADMIN_CORRECTED: 'Admin-Reviewed & Corrected',
  USER_PROVIDED_UNCONFIRMED: 'User-Provided (Unconfirmed by AI)',
  SAMPLE_DATA: 'Sample Data (Illustrative)',
  UNAVAILABLE: 'Unavailable',
};

const EMPTY_OPP_FORM = {
  companyId: '',
  title: '',
  opportunityType: 'INTERNSHIP',
  roleCategory: 'Software Engineering',
  location: '',
  country: 'India',
  isIndia: true,
  isInternational: false,
  workMode: 'HYBRID',
  status: 'DRAFT',
  description: '',
  officialSourceUrl: '',
  compensationText: '',
  durationText: '',
  applicationDeadline: '',
  requiredSkillNames: '',
  allowedAcademicYears: '',
  allowedDegrees: '',
  allowedBranches: '',
  allowedGraduationYears: '',
  minCgpa: '',
  additionalNotes: '',
};

function parseCsvList(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function parseCsvInts(value) {
  return String(value || '')
    .split(',')
    .map((s) => Number(s.trim()))
    .filter((n) => !Number.isNaN(n) && n > 0);
}

function buildEditState(opp) {
  const elig = opp.eligibility || {};
  const latestRec = opp.researchRecords?.[0] || null;
  return {
    title: opp.title || '',
    location: opp.location || '',
    country: opp.country || '',
    workMode: opp.workMode || 'HYBRID',
    officialSourceUrl: opp.officialSourceUrl || '',
    compensationText: opp.compensationText || '',
    durationText: opp.durationText || '',
    applicationDeadline: opp.applicationDeadline
      ? new Date(opp.applicationDeadline).toISOString().slice(0, 10)
      : '',
    description: opp.description || '',
    requiredSkillNames: (opp.requiredSkills || []).map((s) => s.name).join(', '),
    allowedAcademicYears: (elig.allowedAcademicYears || []).join(', '),
    allowedDegrees: (elig.allowedDegrees || []).join(', '),
    allowedBranches: (elig.allowedBranches || []).join(', '),
    allowedGraduationYears: (elig.allowedGraduationYears || []).join(', '),
    minCgpa: elig.minCgpa !== null && elig.minCgpa !== undefined ? String(elig.minCgpa) : '',
    additionalNotes: elig.additionalNotes || '',
    adminNotes: latestRec?.adminNotes || '',
    researchStatus: latestRec?.status || 'PENDING',
    status: opp.status || 'DRAFT',
  };
}

function computeChangedFields(opp, editForm) {
  const initial = buildEditState(opp);
  const changed = [];
  if (editForm.allowedAcademicYears !== initial.allowedAcademicYears) changed.push('academicYears');
  if (editForm.allowedDegrees !== initial.allowedDegrees) changed.push('degrees');
  if (editForm.allowedBranches !== initial.allowedBranches) changed.push('branches');
  if (editForm.allowedGraduationYears !== initial.allowedGraduationYears) changed.push('graduationYears');
  if (editForm.minCgpa !== initial.minCgpa) changed.push('minCgpa');
  if (editForm.compensationText !== initial.compensationText) changed.push('compensationText');
  if (editForm.durationText !== initial.durationText) changed.push('durationText');
  if (editForm.applicationDeadline !== initial.applicationDeadline) changed.push('applicationDeadline');
  if (editForm.officialSourceUrl !== initial.officialSourceUrl) changed.push('officialSourceUrl');
  if (editForm.requiredSkillNames !== initial.requiredSkillNames) changed.push('requiredSkills');
  if (editForm.title !== initial.title) changed.push('roleTitle');
  if (editForm.additionalNotes !== initial.additionalNotes) changed.push('additionalNotes');
  return changed;
}

export default function AdminPortalPage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('opportunities');
  const [data, setData] = useState(null);
  const [duplicates, setDuplicates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [runningResearchKey, setRunningResearchKey] = useState('');

  // Pre-publication review & correction state
  const [reviewOppId, setReviewOppId] = useState(null);
  const [editForm, setEditForm] = useState(null);
  const [savingReview, setSavingReview] = useState(false);

  // Two-step deletion confirmation dialog state
  const [deleteDialog, setDeleteDialog] = useState(null); // { type: 'opportunity' | 'company', item }
  const [deleteConfirmedStep, setDeleteConfirmedStep] = useState(false);
  const [deletingItem, setDeletingItem] = useState(false);

  // Research record note drafts
  const [recordNoteDrafts, setRecordNoteDrafts] = useState({});

  // New Company Form
  const [companyForm, setCompanyForm] = useState({
    name: '',
    industry: '',
    headquarters: '',
    websiteUrl: '',
    careersPageUrl: '',
    description: '',
    isSampleData: false,
  });

  // New Opportunity Form (strictly blank eligibility — never hardcoded defaults)
  const [oppForm, setOppForm] = useState(EMPTY_OPP_FORM);

  // New Source Form
  const [sourceForm, setSourceForm] = useState({
    companyId: '',
    opportunityId: '',
    title: '',
    sourceUrl: '',
    sourceType: 'OFFICIAL_CAREERS',
    reportingPeriod: '2026–2027',
    excerpt: '',
  });

  const loadAdminData = async (preserveReviewId = null) => {
    if (!user || user.role !== 'ADMIN') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [overview, dupRes] = await Promise.all([
        apiRequest('/api/admin/overview'),
        apiRequest('/api/admin/duplicates'),
      ]);
      setData(overview);
      setDuplicates(dupRes.duplicates || []);
      if (overview.companies?.length > 0) {
        setOppForm((prev) => ({ ...prev, companyId: prev.companyId || overview.companies[0].id }));
        setSourceForm((prev) => ({ ...prev, companyId: prev.companyId || overview.companies[0].id }));
      }
      const targetOppId = preserveReviewId ?? reviewOppId;
      if (targetOppId) {
        const matched = overview.opportunities?.find((o) => o.id === targetOppId);
        if (matched) {
          setEditForm(buildEditState(matched));
        }
      }
      const notesMap = {};
      for (const rec of overview.researchRecords || []) {
        notesMap[rec.id] = rec.adminNotes || '';
      }
      setRecordNoteDrafts(notesMap);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, [user?.id, user?.role]);

  const openOpportunityReview = (opp) => {
    setReviewOppId(opp.id);
    setEditForm(buildEditState(opp));
    setError('');
  };

  const closeOpportunityReview = () => {
    setReviewOppId(null);
    setEditForm(null);
  };

  const openDeleteDialog = (type, item) => {
    setDeleteDialog({ type, item });
    setDeleteConfirmedStep(false);
    setError('');
  };

  const closeDeleteDialog = () => {
    if (deletingItem) return;
    setDeleteDialog(null);
    setDeleteConfirmedStep(false);
  };

  useEffect(() => {
    if (!reviewOppId && !deleteDialog) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (deleteDialog) closeDeleteDialog();
        else closeOpportunityReview();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [reviewOppId, deleteDialog, deletingItem]);

  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-2xl p-8 max-w-xl mx-auto text-center space-y-4">
        <ShieldAlert className="w-8 h-8 text-[#1B7A6D] mx-auto" />
        <h2 className="font-display text-xl font-bold text-[#1D2B27]">
          Administrator Access Required
        </h2>
        <p className="text-sm text-[#53645F]">
          {user
            ? `Your account (${user.email}) has role ${user.role}. Administrator privileges are required to manage companies, research records, and user reports.`
            : 'Sign in with an administrator account or use Admin Setup on the Sign In page if no administrator has been initialized yet.'}
        </p>
        <Link
          to={user ? '/dashboard' : '/auth'}
          state={!user ? { from: '/admin' } : undefined}
          className="inline-block px-5 py-2.5 text-sm font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg"
        >
          {user ? 'Return to Dashboard' : 'Go to Sign In / Admin Setup'}
        </Link>
      </div>
    );
  }

  const handleCreateCompany = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/admin/companies', { method: 'POST', body: companyForm });
      setCompanyForm({
        name: '',
        industry: '',
        headquarters: '',
        websiteUrl: '',
        careersPageUrl: '',
        description: '',
        isSampleData: false,
      });
      setFeedback('Company added successfully.');
      await loadAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateOpportunity = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      const academicYears = parseCsvList(oppForm.allowedAcademicYears);
      const degrees = parseCsvList(oppForm.allowedDegrees);
      const branches = parseCsvList(oppForm.allowedBranches);
      const graduationYears = parseCsvInts(oppForm.allowedGraduationYears);
      const minCgpa = oppForm.minCgpa ? Number(oppForm.minCgpa) : null;

      const res = await apiRequest('/api/admin/opportunities', {
        method: 'POST',
        body: {
          companyId: oppForm.companyId,
          title: oppForm.title,
          opportunityType: oppForm.opportunityType,
          roleCategory: oppForm.roleCategory,
          location: oppForm.location.trim() || null,
          country: oppForm.country,
          isIndia: oppForm.isIndia,
          isInternational: oppForm.isInternational,
          workMode: oppForm.workMode,
          status: oppForm.status,
          description: oppForm.description.trim() || null,
          officialSourceUrl: oppForm.officialSourceUrl,
          compensationText: oppForm.compensationText.trim() || null,
          durationText: oppForm.durationText.trim() || null,
          applicationDeadline: oppForm.applicationDeadline || null,
          requiredSkillNames: parseCsvList(oppForm.requiredSkillNames),
          eligibility: {
            allowedAcademicYears: academicYears,
            allowedDegrees: degrees,
            allowedBranches: branches,
            allowedGraduationYears: graduationYears,
            minCgpa,
            cgpaScale: minCgpa !== null ? '10.0' : null,
            additionalNotes: oppForm.additionalNotes || null,
          },
        },
      });
      setFeedback(
        res.opportunity?.status === 'PUBLISHED'
          ? 'Opportunity created and published.'
          : 'Opportunity saved as Draft for AI research and administrator review before publication.'
      );
      setOppForm((prev) => ({
        ...EMPTY_OPP_FORM,
        companyId: prev.companyId,
      }));
      if (res.opportunity?.id) {
        setReviewOppId(res.opportunity.id);
      }
      await loadAdminData(res.opportunity?.id || null);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveOpportunityReview = async (publishNow = false) => {
    if (!reviewedOpportunity || !editForm) return;
    setSavingReview(true);
    setError('');
    setFeedback('');
    try {
      const changedFields = computeChangedFields(reviewedOpportunity, editForm);
      const minCgpaVal = editForm.minCgpa.trim() !== '' ? Number(editForm.minCgpa) : null;
      const nextStatus = publishNow ? 'PUBLISHED' : editForm.status;

      await apiRequest(`/api/admin/opportunities/${reviewedOpportunity.id}`, {
        method: 'PUT',
        body: {
          title: editForm.title,
          location: editForm.location.trim() || null,
          country: editForm.country,
          workMode: editForm.workMode,
          officialSourceUrl: editForm.officialSourceUrl,
          compensationText: editForm.compensationText.trim() || null,
          durationText: editForm.durationText.trim() || null,
          applicationDeadline: editForm.applicationDeadline || null,
          description: editForm.description.trim() || null,
          status: nextStatus,
          requiredSkillNames: parseCsvList(editForm.requiredSkillNames),
          eligibility: {
            allowedAcademicYears: parseCsvList(editForm.allowedAcademicYears),
            allowedDegrees: parseCsvList(editForm.allowedDegrees),
            allowedBranches: parseCsvList(editForm.allowedBranches),
            allowedGraduationYears: parseCsvInts(editForm.allowedGraduationYears),
            minCgpa: minCgpaVal,
            cgpaScale: minCgpaVal !== null ? '10.0' : null,
            additionalNotes: editForm.additionalNotes.trim() || null,
          },
          correctedFields: changedFields,
          adminNotes: editForm.adminNotes,
          researchStatus: editForm.researchStatus,
          markResearchPublished: publishNow,
        },
      });
      setFeedback(
        publishNow
          ? 'Corrections saved, locked against AI overwrite, and opportunity published.'
          : 'Opportunity corrections saved and locked against subsequent AI overwrites.'
      );
      await loadAdminData(reviewedOpportunity.id);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingReview(false);
    }
  };

  const handleOpportunityStatusChange = async (id, status) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/admin/opportunities/${id}`, {
        method: 'PUT',
        body: { status },
      });
      setFeedback(`Opportunity status updated to ${status}.`);
      await loadAdminData(reviewOppId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRunResearch = async (companyId, opportunityId, forceRefresh = false) => {
    if (!opportunityId) {
      setError('Research auditing is only available for opportunities. Select an opportunity first.');
      return;
    }
    setError('');
    setFeedback('');
    setRunningResearchKey(opportunityId);
    try {
      const res = await apiRequest('/api/admin/research/run', {
        method: 'POST',
        body: { companyId, opportunityId, forceRefresh },
      });
      setFeedback(
        res.fromCache
          ? 'Returned cached research audit record (use Re-run to force a fresh check).'
          : 'Completed Azure AI research audit. Review extracted findings, sources, and inconsistencies before publishing.'
      );
      await loadAdminData(opportunityId);
      setReviewOppId(opportunityId);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunningResearchKey('');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteDialog || !deleteConfirmedStep) return;
    setDeletingItem(true);
    setError('');
    setFeedback('');
    try {
      if (deleteDialog.type === 'opportunity') {
        const targetId = deleteDialog.item.id;
        const res = await apiRequest(`/api/admin/opportunities/${targetId}`, { method: 'DELETE' });
        if (reviewOppId === targetId) {
          closeOpportunityReview();
        }
        setFeedback(`Deleted opportunity "${res.deletedOpportunity?.title || deleteDialog.item.title}" and cleaned up linked records.`);
      } else {
        const targetId = deleteDialog.item.id;
        const res = await apiRequest(`/api/admin/companies/${targetId}`, { method: 'DELETE' });
        setFeedback(`Deleted company "${res.deletedCompany?.name || deleteDialog.item.name}".`);
      }
      setDeleteDialog(null);
      setDeleteConfirmedStep(false);
      await loadAdminData(reviewOppId === deleteDialog?.item?.id ? null : reviewOppId);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingItem(false);
    }
  };

  const handleUpdateResearchRecord = async (recordId, status) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/admin/research/${recordId}`, {
        method: 'PATCH',
        body: { status, adminNotes: recordNoteDrafts[recordId] ?? '' },
      });
      setFeedback('Research record review saved.');
      await loadAdminData(reviewOppId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddSource = async (e) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    try {
      await apiRequest('/api/admin/sources', {
        method: 'POST',
        body: {
          ...sourceForm,
          opportunityId: sourceForm.opportunityId || null,
        },
      });
      setFeedback('Research source saved.');
      setSourceForm((prev) => ({ ...prev, title: '', sourceUrl: '', excerpt: '' }));
      await loadAdminData(reviewOppId);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleResolveReport = async (reportId, status) => {
    setError('');
    setFeedback('');
    try {
      await apiRequest(`/api/admin/reports/${reportId}`, {
        method: 'PATCH',
        body: { status },
      });
      setFeedback(`Report marked ${status}.`);
      await loadAdminData(reviewOppId);
    } catch (err) {
      setError(err.message);
    }
  };

  const reviewedOpportunity = reviewOppId
    ? data?.opportunities?.find((o) => o.id === reviewOppId) || null
    : null;
  const reviewedRecord = reviewedOpportunity?.researchRecords?.[0] || null;
  const reviewedRawAi = reviewedRecord?.rawAiFindings || {};
  const reviewedEligAi = reviewedRawAi?.eligibilitySummary || {};
  const reviewedSourceClass =
    reviewedRecord?.sourceClassification || reviewedOpportunity?.provenance?.sourceClassification || null;
  const reviewedInconsistencies = reviewedRecord?.inconsistencies || [];
  const reviewedMissing = reviewedRecord?.missingFields || [];
  const reviewedFieldEvidence = reviewedRecord?.fieldEvidence || {};
  const reviewedAnalytics = reviewedOpportunity?.analytics?.[0] || null;

  const tabs = [
    { id: 'opportunities', label: `Opportunities (${data?.opportunities?.length || 0})` },
    { id: 'companies', label: `Companies (${data?.companies?.length || 0})` },
    { id: 'research', label: `Research Records (${data?.researchRecords?.length || 0})` },
    { id: 'sources', label: `Sources (${data?.sources?.length || 0})` },
    { id: 'duplicates', label: `Duplicates (${duplicates.length})` },
    { id: 'reports', label: `User Reports (${data?.reports?.length || 0})` },
  ];

  const renderFieldEvidenceUrls = (fieldKey) => {
    const ev = reviewedFieldEvidence?.[fieldKey];
    if (!ev) return null;
    return (
      <div className="mt-1 space-y-0.5 text-[11px] text-[#53645F]">
        {ev.evidenceNote && <div>Evidence: {ev.evidenceNote}</div>}
        {Array.isArray(ev.supportedByUrls) && ev.supportedByUrls.length > 0 && (
          <div className="flex flex-wrap gap-x-3 gap-y-1">
            {ev.supportedByUrls.map((url) => (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#1B7A6D] hover:underline break-all"
              >
                <span>{url}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl font-bold text-[#1D2B27]">
          Go4it Admin Governance Portal
        </h2>
        <p className="text-sm text-[#53645F] mt-1">
          Inspect AI research findings before publication, preserve manual entries, resolve inconsistencies, and manage verified sources.
        </p>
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

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-[#DCEAE5] rounded-xl">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#35B6A4] text-white'
                : 'text-[#53645F] hover:bg-[#E8F7F3] hover:text-[#1D2B27]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 bg-white border border-[#DCEAE5] rounded-xl animate-pulse" />
      ) : (
        <>
          {activeTab === 'opportunities' && (
            <div className="space-y-6">

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleCreateOpportunity}
                  className="lg:col-span-5 bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3"
                >
                  <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                    Create Opportunity (Draft by Default)
                  </h3>
                  <p className="text-[11px] text-[#53645F]">
                    Blank eligibility fields remain unavailable until documented by AI research or entered explicitly here.
                  </p>
                  <select
                    required
                    value={oppForm.companyId}
                    onChange={(e) => setOppForm({ ...oppForm, companyId: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                  >
                    {data?.companies?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Role title"
                    value={oppForm.title}
                    onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <select
                      value={oppForm.opportunityType}
                      onChange={(e) => setOppForm({ ...oppForm, opportunityType: e.target.value })}
                      className="px-2.5 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    >
                      <option value="INTERNSHIP">Internship</option>
                      <option value="FULL_TIME">Full-Time</option>
                    </select>
                    <select
                      value={oppForm.workMode}
                      onChange={(e) => setOppForm({ ...oppForm, workMode: e.target.value })}
                      className="px-2.5 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    >
                      <option value="HYBRID">Hybrid</option>
                      <option value="ONSITE">On-site</option>
                      <option value="REMOTE">Remote</option>
                    </select>
                    <select
                      value={oppForm.status}
                      onChange={(e) => setOppForm({ ...oppForm, status: e.target.value })}
                      className="px-2.5 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    >
                      <option value="DRAFT">Draft (Review First)</option>
                      <option value="PUBLISHED">Publish Now</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="City / Location (optional)"
                      value={oppForm.location}
                      onChange={(e) => setOppForm({ ...oppForm, location: e.target.value })}
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Country"
                      value={oppForm.country}
                      onChange={(e) =>
                        setOppForm({
                          ...oppForm,
                          country: e.target.value,
                          isIndia: e.target.value.toLowerCase() === 'india',
                          isInternational: e.target.value.toLowerCase() !== 'india',
                        })
                      }
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                  </div>
                  <input
                    type="url"
                    required
                    placeholder="Specific Official Source URL (https://...)"
                    value={oppForm.officialSourceUrl}
                    onChange={(e) => setOppForm({ ...oppForm, officialSourceUrl: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Compensation (optional)"
                      value={oppForm.compensationText}
                      onChange={(e) => setOppForm({ ...oppForm, compensationText: e.target.value })}
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Duration (optional)"
                      value={oppForm.durationText}
                      onChange={(e) => setOppForm({ ...oppForm, durationText: e.target.value })}
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Required skills (comma-separated, optional)"
                    value={oppForm.requiredSkillNames}
                    onChange={(e) => setOppForm({ ...oppForm, requiredSkillNames: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Academic years (optional)"
                      value={oppForm.allowedAcademicYears}
                      onChange={(e) => setOppForm({ ...oppForm, allowedAcademicYears: e.target.value })}
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Graduation years (optional)"
                      value={oppForm.allowedGraduationYears}
                      onChange={(e) =>
                        setOppForm({ ...oppForm, allowedGraduationYears: e.target.value })
                      }
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      placeholder="Eligible degrees (optional)"
                      value={oppForm.allowedDegrees}
                      onChange={(e) => setOppForm({ ...oppForm, allowedDegrees: e.target.value })}
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Eligible branches (optional)"
                      value={oppForm.allowedBranches}
                      onChange={(e) => setOppForm({ ...oppForm, allowedBranches: e.target.value })}
                      className="px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#53645F] mb-1">
                        Application Deadline (optional)
                      </label>
                      <input
                        type="date"
                        value={oppForm.applicationDeadline}
                        onChange={(e) => setOppForm({ ...oppForm, applicationDeadline: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#53645F] mb-1">
                        Min CGPA (optional)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Min CGPA (optional)"
                        value={oppForm.minCgpa}
                        onChange={(e) => setOppForm({ ...oppForm, minCgpa: e.target.value })}
                        className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    placeholder="Opportunity summary & overview (optional)..."
                    value={oppForm.description}
                    onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 px-4 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
                  >
                    Save Opportunity
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white border border-[#DCEAE5] rounded-xl divide-y divide-[#EDF4F1]">
                  {data?.opportunities?.map((opp) => {
                    const incCount = opp.provenance?.inconsistencies?.length || 0;
                    const missCount = opp.provenance?.unavailableFields?.length || 0;
                    const isReviewing = reviewOppId === opp.id;
                    return (
                      <div
                        key={opp.id}
                        className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isReviewing ? 'bg-[#E8F7F3]/60' : ''
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="text-xs text-[#1B7A6D] font-medium">
                            {opp.company?.name} · {opp.provenance?.label || 'User-Provided'}
                          </div>
                          <div className="text-sm font-semibold text-[#1D2B27] truncate">{opp.title}</div>
                          <div className="text-xs text-[#53645F]">
                            {formatOpportunityType(opp.opportunityType)}
                            {opp.location ? ` · ${opp.location}` : opp.country ? ` · ${opp.country}` : ''}
                            {` · Status: ${opp.status}`}
                            {incCount > 0 ? ` · ${incCount} inconsistencies` : ''}
                            {missCount > 0 ? ` · ${missCount} unavailable fields` : ''}
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => openOpportunityReview(opp)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D2B27] bg-white border border-[#DCEAE5] hover:border-[#35B6A4] rounded-lg cursor-pointer"
                          >
                            <FileSearch className="w-3.5 h-3.5 text-[#1B7A6D]" />
                            <span>Review &amp; Publish</span>
                          </button>
                          <button
                            type="button"
                            disabled={runningResearchKey === opp.id}
                            onClick={() => handleRunResearch(opp.companyId, opp.id, true)}
                            className="px-2.5 py-1.5 text-xs font-medium text-[#1B7A6D] bg-[#E8F7F3] rounded-lg cursor-pointer"
                          >
                            {runningResearchKey === opp.id ? 'Running...' : 'Audit Record'}
                          </button>
                          <select
                            value={opp.status}
                            onChange={(e) => handleOpportunityStatusChange(opp.id, e.target.value)}
                            className="px-2.5 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                          >
                            <option value="DRAFT">Draft</option>
                            <option value="PUBLISHED">Published</option>
                            <option value="ARCHIVED">Archived</option>
                          </select>
                          <button
                            type="button"
                            onClick={() => openDeleteDialog('opportunity', opp)}
                            aria-label={`Delete opportunity ${opp.title}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] hover:bg-[#FEE4E2] rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'companies' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleCreateCompany}
                className="lg:col-span-5 bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3"
              >
                <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                  Add Company
                </h3>
                <input
                  type="text"
                  required
                  placeholder="Company Name"
                  value={companyForm.name}
                  onChange={(e) => setCompanyForm({ ...companyForm, name: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="Industry"
                  value={companyForm.industry}
                  onChange={(e) => setCompanyForm({ ...companyForm, industry: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <input
                  type="text"
                  required
                  placeholder="Headquarters"
                  value={companyForm.headquarters}
                  onChange={(e) => setCompanyForm({ ...companyForm, headquarters: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <input
                  type="url"
                  required
                  placeholder="Website URL (https://...)"
                  value={companyForm.websiteUrl}
                  onChange={(e) => setCompanyForm({ ...companyForm, websiteUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <input
                  type="url"
                  required
                  placeholder="Official Careers Page URL (https://...)"
                  value={companyForm.careersPageUrl}
                  onChange={(e) => setCompanyForm({ ...companyForm, careersPageUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Company summary..."
                  value={companyForm.description}
                  onChange={(e) => setCompanyForm({ ...companyForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <button
                  type="submit"
                  className="w-full py-2 px-4 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
                >
                  Save Company
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-[#DCEAE5] rounded-xl divide-y divide-[#EDF4F1]">
                {data?.companies?.map((company) => (
                  <div key={company.id} className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[#1D2B27] truncate">{company.name}</div>
                      <div className="text-xs text-[#53645F]">
                        {company.industry} · {company.headquarters} · {company._count?.opportunities || 0} opportunities
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openDeleteDialog('company', company)}
                      aria-label={`Delete company ${company.name}`}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#B42318] bg-[#FEF3F2] border border-[#FECDCA] hover:bg-[#FEE4E2] rounded-lg shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'research' && (
            <div className="space-y-4">
              <div className="bg-[#E8F7F3] border border-[#A9E5DA] rounded-xl p-5 space-y-3 text-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="font-semibold text-[#1D2B27]">
                    Primary AI Research Provider: {data?.researchProviders?.activeProvider}
                  </div>
                  {data?.opportunities?.[0] && (
                    <button
                      type="button"
                      disabled={runningResearchKey === data.opportunities[0].id}
                      onClick={() =>
                        handleRunResearch(
                          data.opportunities[0].companyId,
                          data.opportunities[0].id,
                          true
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer self-start"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${
                          runningResearchKey === data.opportunities[0].id ? 'animate-spin' : ''
                        }`}
                      />
                      <span>Test Opportunity Research Audit</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {data?.researchProviders?.providers?.map((p) => (
                    <div key={p.name} className="bg-white border border-[#DCEAE5] rounded-lg p-3.5 space-y-1">
                      <div className="font-semibold text-[#1D2B27]">
                        {p.name} · {p.configured ? `Configured (${p.deploymentName})` : 'Credentials required'}
                      </div>
                      <div className="text-[#53645F]">{p.description}</div>
                      {!p.configured && p.missingEnvVars?.length > 0 && (
                        <div className="text-[#B42318] font-medium">
                          Missing environment variable(s): {p.missingEnvVars.join(', ')}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#DCEAE5] rounded-xl divide-y divide-[#EDF4F1]">
                {data?.researchRecords?.length === 0 ? (
                  <div className="p-6 text-sm text-[#53645F]">
                    No research records created yet. Run an audit from the Opportunities tab to inspect findings.
                  </div>
                ) : (
                  data?.researchRecords?.map((rec) => {
                    const ai = rec.rawAiFindings || {};
                    const aiElig = ai.eligibilitySummary || {};
                    const linkedOpp = rec.opportunityId
                      ? data?.opportunities?.find((o) => o.id === rec.opportunityId)
                      : null;

                    return (
                      <div key={rec.id} className="p-5 space-y-3 text-xs">
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0">
                            <div className="text-[#1B7A6D] font-medium">
                              {rec.company?.name}
                              {rec.opportunity ? ` · ${rec.opportunity.title} (${rec.opportunity.status})` : ' · Company-level'}
                              {' · '}Provider: {rec.providerName} · Retrieved {formatDate(rec.retrievedAt)}
                            </div>
                            <div className="text-sm font-semibold text-[#1D2B27]">{rec.querySummary}</div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {linkedOpp && (
                              <button
                                type="button"
                                onClick={() => openOpportunityReview(linkedOpp)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#1D2B27] bg-[#E8F7F3] rounded-lg cursor-pointer"
                              >
                                <FileSearch className="w-3.5 h-3.5 text-[#1B7A6D]" />
                                <span>Review &amp; Publish</span>
                              </button>
                            )}
                            <select
                              value={rec.status}
                              onChange={(e) => handleUpdateResearchRecord(rec.id, e.target.value)}
                              className="px-3 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                            >
                              <option value="NEEDS_CORRECTION">Needs Correction</option>
                              <option value="PENDING">Pending Review</option>
                              <option value="CACHED">Cached</option>
                              <option value="PUBLISHED">Published</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg p-3.5 text-[#53645F]">
                          <div>
                            <strong className="text-[#1D2B27]">Academic Years (AI): </strong>
                            {Array.isArray(aiElig.academicYears) && aiElig.academicYears.length
                              ? aiElig.academicYears.join(', ')
                              : 'Unavailable'}
                          </div>
                          <div>
                            <strong className="text-[#1D2B27]">Degrees (AI): </strong>
                            {Array.isArray(aiElig.degrees) && aiElig.degrees.length
                              ? aiElig.degrees.join(', ')
                              : 'Unavailable'}
                          </div>
                          <div>
                            <strong className="text-[#1D2B27]">Branches (AI): </strong>
                            {Array.isArray(aiElig.branches) && aiElig.branches.length
                              ? aiElig.branches.join(', ')
                              : 'Unavailable'}
                          </div>
                          <div>
                            <strong className="text-[#1D2B27]">Min CGPA (AI): </strong>
                            {aiElig.minCgpa !== null && aiElig.minCgpa !== undefined ? aiElig.minCgpa : 'Unavailable'}
                          </div>
                          <div>
                            <strong className="text-[#1D2B27]">Compensation (AI): </strong>
                            {ai.compensationText || 'Unavailable'}
                          </div>
                          <div>
                            <strong className="text-[#1D2B27]">Deadline (AI): </strong>
                            {ai.applicationDeadline || 'Unavailable'}
                          </div>
                          <div className="md:col-span-2">
                            <strong className="text-[#1D2B27]">Selection Analytics Note: </strong>
                            {ai.selectionStatisticsNote || 'Unavailable in current sources'}
                          </div>
                        </div>

                        {rec.inconsistencies?.length > 0 && (
                          <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-lg p-3 space-y-1 text-[#912018]">
                            <div className="font-semibold">
                              Detected Inconsistencies ({rec.inconsistencies.length}):
                            </div>
                            {rec.inconsistencies.map((inc, idx) => (
                              <div key={idx}>• {inc.message}</div>
                            ))}
                          </div>
                        )}

                        <div className="space-y-1 text-[#53645F]">
                          <div>
                            <strong className="text-[#1D2B27]">Unavailable / Missing Fields: </strong>
                            {rec.missingFields?.length ? rec.missingFields.join(', ') : 'None'}
                          </div>
                          <div>
                            <strong className="text-[#1D2B27]">Preserved Sources: </strong>
                            {rec.sourceUrls?.length ? (
                              <span className="inline-flex flex-wrap gap-x-3 gap-y-1">
                                {rec.sourceUrls.map((url) => (
                                  <a
                                    key={url}
                                    href={url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[#1B7A6D] hover:underline break-all"
                                  >
                                    {url}
                                  </a>
                                ))}
                              </span>
                            ) : (
                              'None'
                            )}
                          </div>
                          {rec.adminCorrections?.lockedByAdmin && (
                            <div className="text-[#1B7A6D] font-medium">
                              Admin corrections locked for: {rec.adminCorrections.correctedFields?.join(', ') || 'reviewed fields'}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2 pt-1">
                          <input
                            type="text"
                            placeholder="Administrator review notes..."
                            value={recordNoteDrafts[rec.id] ?? ''}
                            onChange={(e) =>
                              setRecordNoteDrafts((prev) => ({ ...prev, [rec.id]: e.target.value }))
                            }
                            className="flex-1 px-3 py-1.5 bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateResearchRecord(rec.id, rec.status)}
                            className="px-3 py-1.5 font-medium text-[#1D2B27] bg-[#E8F7F3] hover:bg-[#A9E5DA]/60 rounded-lg cursor-pointer shrink-0"
                          >
                            Save Note
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {activeTab === 'sources' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleAddSource}
                className="lg:col-span-5 bg-white border border-[#DCEAE5] rounded-xl p-5 space-y-3"
              >
                <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                  Add Research Source
                </h3>
                <select
                  required
                  value={sourceForm.companyId}
                  onChange={(e) => setSourceForm({ ...sourceForm, companyId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                >
                  {data?.companies?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={sourceForm.opportunityId}
                  onChange={(e) => setSourceForm({ ...sourceForm, opportunityId: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                >
                  <option value="">Company-wide / General Source</option>
                  {data?.opportunities
                    ?.filter((o) => !sourceForm.companyId || o.companyId === sourceForm.companyId)
                    .map((o) => (
                      <option key={o.id} value={o.id}>
                        Opportunity-specific: {o.title}
                      </option>
                    ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Source Title"
                  value={sourceForm.title}
                  onChange={(e) => setSourceForm({ ...sourceForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <input
                  type="url"
                  required
                  placeholder="Source URL (https://...)"
                  value={sourceForm.sourceUrl}
                  onChange={(e) => setSourceForm({ ...sourceForm, sourceUrl: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <select
                  value={sourceForm.sourceType}
                  onChange={(e) => setSourceForm({ ...sourceForm, sourceType: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                >
                  <option value="OFFICIAL_CAREERS">Official Careers / Opportunity Page</option>
                  <option value="UNIVERSITY_PLACEMENT">University Placement Report</option>
                  <option value="PUBLIC_REPORT">Public Cohort Report</option>
                  <option value="ENGINEERING_BLOG">Engineering Blog</option>
                </select>
                <input
                  type="text"
                  placeholder="Reporting Period (e.g. 2026–2027)"
                  value={sourceForm.reportingPeriod}
                  onChange={(e) => setSourceForm({ ...sourceForm, reportingPeriod: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <textarea
                  rows={2}
                  placeholder="Quoted excerpt from source (optional)"
                  value={sourceForm.excerpt}
                  onChange={(e) => setSourceForm({ ...sourceForm, excerpt: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg"
                />
                <button
                  type="submit"
                  className="w-full py-2 px-4 text-xs font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
                >
                  Save Source
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-[#DCEAE5] rounded-xl divide-y divide-[#EDF4F1]">
                {data?.sources?.map((src) => (
                  <div key={src.id} className="p-4 space-y-1">
                    <div className="text-xs text-[#1B7A6D] font-medium">
                      {src.company?.name}
                      {src.opportunity ? ` · ${src.opportunity.title}` : ' · General Company'}
                      {' · '}{src.sourceType.replace(/_/g, ' ')} · {src.reportingPeriod || 'Undated'}
                    </div>
                    <div className="text-sm font-semibold text-[#1D2B27]">{src.title}</div>
                    <a
                      href={src.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[#53645F] hover:text-[#1B7A6D] break-all"
                    >
                      {src.sourceUrl}
                    </a>
                    {src.excerpt && <p className="text-xs text-[#53645F] pt-1">{src.excerpt}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'duplicates' && (
            <div className="bg-white border border-[#DCEAE5] rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-semibold text-[#1D2B27]">
                Duplicate Opportunity Detection
              </h3>
              {duplicates.length === 0 ? (
                <p className="text-sm text-[#53645F]">
                  No duplicate URLs or matching company/title pairs detected across current opportunities.
                </p>
              ) : (
                <ul className="divide-y divide-[#EDF4F1]">
                  {duplicates.map((pair, idx) => (
                    <li key={idx} className="py-3 text-xs space-y-1">
                      <div className="font-semibold text-[#B42318]">{pair.reason}</div>
                      <div>1. {pair.first.title} ({pair.first.company})</div>
                      <div>2. {pair.second.title} ({pair.second.company})</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {activeTab === 'reports' && (
            <div className="bg-white border border-[#DCEAE5] rounded-xl divide-y divide-[#EDF4F1]">
              {data?.reports?.length === 0 ? (
                <div className="p-6 text-sm text-[#53645F]">
                  No user data correction reports submitted yet.
                </div>
              ) : (
                data?.reports?.map((rep) => (
                  <div key={rep.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-xs text-[#1B7A6D] font-medium">
                        {rep.reportType} · {rep.opportunity?.title || rep.company?.name || 'General'} · {formatDate(rep.createdAt)}
                      </div>
                      <p className="text-sm text-[#1D2B27]">{rep.description}</p>
                    </div>
                    <select
                      value={rep.status}
                      onChange={(e) => handleResolveReport(rep.id, e.target.value)}
                      className="px-3 py-1.5 text-xs bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg shrink-0"
                    >
                      <option value="OPEN">Open</option>
                      <option value="IN_REVIEW">In Review</option>
                      <option value="RESOLVED">Resolved</option>
                      <option value="DISMISSED">Dismissed</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          )}
        </>
      )}

      {/* Responsive Pre-Publication Research Review & Publish Popup Drawer */}
      {reviewedOpportunity && editForm && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#1D2B27]/40 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-review-drawer-title"
          onClick={closeOpportunityReview}
        >
          <div
            className="w-full max-w-5xl bg-white h-full overflow-y-auto shadow-2xl border-l border-[#DCEAE5] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sticky Drawer Header */}
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-[#DCEAE5] px-5 sm:px-7 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#1B7A6D]">
                  Review &amp; Publish · {reviewedOpportunity.company?.name} · Status: {reviewedOpportunity.status}
                </div>
                <h3
                  id="admin-review-drawer-title"
                  className="font-display text-lg sm:text-xl font-bold text-[#1D2B27] mt-0.5 truncate"
                >
                  {reviewedOpportunity.title}
                </h3>
                <div className="text-xs text-[#53645F] mt-0.5">
                  Data Origin: {reviewedOpportunity.provenance?.label || 'User-Provided'}
                  {reviewedRecord
                    ? ` · Provider: ${reviewedRecord.providerName} · Retrieved ${formatDate(reviewedRecord.retrievedAt)} · Audit Status: ${reviewedRecord.status}`
                    : ' · No AI research record run yet for this opportunity'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={runningResearchKey === reviewedOpportunity.id}
                  onClick={() =>
                    handleRunResearch(reviewedOpportunity.companyId, reviewedOpportunity.id, true)
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1B7A6D] bg-[#E8F7F3] hover:bg-[#A9E5DA]/50 rounded-lg cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      runningResearchKey === reviewedOpportunity.id ? 'animate-spin' : ''
                    }`}
                  />
                  <span>
                    {reviewedRecord ? 'Re-run Azure AI Research' : 'Run Azure AI Research'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={closeOpportunityReview}
                  aria-label="Close Review Drawer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#53645F] bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg hover:text-[#1D2B27] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* Scrollable Drawer Body */}
            <div className="p-5 sm:p-7 space-y-6">
              {(reviewedInconsistencies.length > 0 ||
                !reviewedOpportunity.provenance?.hasSpecificOpportunityUrl) && (
                <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-4 space-y-2 text-xs text-[#912018]">
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>Attention Required Before Publication</span>
                  </div>
                  {!reviewedOpportunity.provenance?.hasSpecificOpportunityUrl && (
                    <div>
                      The linked official URL matches the company&apos;s general website or careers portal rather than a specific vacancy URL. General careers pages cannot confirm opportunity-specific eligibility or deadlines.
                    </div>
                  )}
                  {reviewedInconsistencies.map((inc, idx) => (
                    <div key={idx}>
                      • <strong>{inc.label}:</strong> {inc.message}
                    </div>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Left Column: Complete Research Findings, Sources, Provenance, Analytics */}
                <div className="xl:col-span-7 space-y-5">
                  <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-4 space-y-3 text-xs">
                    <div className="font-semibold text-[#1D2B27]">
                      Source Classification (Specific Vacancy vs. General Careers Page)
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-medium text-[#1B7A6D]">
                        Specific Official Opportunity Sources ({reviewedSourceClass?.specificSources?.length || 0})
                      </div>
                      {reviewedSourceClass?.specificSources?.length > 0 ? (
                        <ul className="space-y-1">
                          {reviewedSourceClass.specificSources.map((src, i) => (
                            <li key={i}>
                              <span className="text-[#1D2B27] font-medium">{src.title}: </span>
                              <a
                                href={src.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1B7A6D] hover:underline break-all"
                              >
                                {src.sourceUrl}
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[#53645F]">
                          None linked yet — no specific official vacancy page URL has been supplied for this role.
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-[#DCEAE5]">
                      <div className="font-medium text-[#53645F]">
                        General Company Careers &amp; Reference Sources ({reviewedSourceClass?.generalSources?.length || 0})
                      </div>
                      {reviewedSourceClass?.generalSources?.length > 0 ? (
                        <ul className="space-y-1">
                          {reviewedSourceClass.generalSources.map((src, i) => (
                            <li key={i}>
                              <span className="text-[#1D2B27]">{src.title}: </span>
                              <a
                                href={src.sourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#1B7A6D] hover:underline break-all"
                              >
                                {src.sourceUrl}
                              </a>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-[#53645F]">No general company sources listed.</div>
                      )}
                    </div>
                  </div>

                  <div className="border border-[#DCEAE5] rounded-xl overflow-hidden">
                    <div className="bg-[#E8F7F3] px-4 py-3 flex items-center justify-between text-xs font-semibold text-[#1D2B27]">
                      <span>Extracted Fields, Saved Values, Provenance &amp; Supporting Sources</span>
                      {reviewedRecord?.adminCorrections?.lockedByAdmin && (
                        <span className="inline-flex items-center gap-1 text-[#1B7A6D]">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Admin Corrections Locked</span>
                        </span>
                      )}
                    </div>
                    <div className="divide-y divide-[#EDF4F1] text-xs">
                      {[
                        {
                          key: 'academicYears',
                          label: 'Academic Years',
                          saved: reviewedOpportunity.eligibility?.allowedAcademicYears?.join(', '),
                          ai: Array.isArray(reviewedEligAi.academicYears)
                            ? reviewedEligAi.academicYears.join(', ')
                            : null,
                        },
                        {
                          key: 'degrees',
                          label: 'Eligible Degrees',
                          saved: reviewedOpportunity.eligibility?.allowedDegrees?.join(', '),
                          ai: Array.isArray(reviewedEligAi.degrees)
                            ? reviewedEligAi.degrees.join(', ')
                            : null,
                        },
                        {
                          key: 'branches',
                          label: 'Eligible Branches',
                          saved: reviewedOpportunity.eligibility?.allowedBranches?.join(', '),
                          ai: Array.isArray(reviewedEligAi.branches)
                            ? reviewedEligAi.branches.join(', ')
                            : null,
                        },
                        {
                          key: 'graduationYears',
                          label: 'Graduation Years',
                          saved: reviewedOpportunity.eligibility?.allowedGraduationYears?.join(', '),
                          ai: Array.isArray(reviewedEligAi.graduationYears)
                            ? reviewedEligAi.graduationYears.join(', ')
                            : null,
                        },
                        {
                          key: 'minCgpa',
                          label: 'Minimum CGPA',
                          saved:
                            reviewedOpportunity.eligibility?.minCgpa !== null &&
                            reviewedOpportunity.eligibility?.minCgpa !== undefined
                              ? `${reviewedOpportunity.eligibility.minCgpa} / ${
                                  reviewedOpportunity.eligibility.cgpaScale || '10.0'
                                }`
                              : '',
                          ai:
                            reviewedEligAi.minCgpa !== null && reviewedEligAi.minCgpa !== undefined
                              ? String(reviewedEligAi.minCgpa)
                              : null,
                        },
                        {
                          key: 'requiredSkills',
                          label: 'Required Skills',
                          saved: (reviewedOpportunity.requiredSkills || []).map((s) => s.name).join(', '),
                          ai: Array.isArray(reviewedRawAi.requiredSkills)
                            ? reviewedRawAi.requiredSkills.join(', ')
                            : null,
                        },
                        {
                          key: 'compensationText',
                          label: 'Compensation',
                          saved: reviewedOpportunity.compensationText || '',
                          ai: reviewedRawAi.compensationText || null,
                        },
                        {
                          key: 'durationText',
                          label: 'Duration',
                          saved: reviewedOpportunity.durationText || '',
                          ai: reviewedRawAi.durationText || null,
                        },
                        {
                          key: 'applicationDeadline',
                          label: 'Application Deadline',
                          saved: reviewedOpportunity.applicationDeadline
                            ? formatDate(reviewedOpportunity.applicationDeadline, { utcDateOnly: true })
                            : '',
                          ai: reviewedRawAi.applicationDeadline || null,
                        },
                      ].map((row) => {
                        const provCode =
                          reviewedOpportunity.provenance?.fields?.[row.key] ||
                          (row.saved ? 'USER_PROVIDED_UNCONFIRMED' : 'UNAVAILABLE');
                        return (
                          <div key={row.key} className="p-3.5 space-y-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-semibold text-[#1D2B27]">{row.label}</span>
                              <span className="text-[11px] font-medium text-[#1B7A6D]">
                                {PROVENANCE_LABELS[provCode] || provCode}
                              </span>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[#53645F]">
                              <div>
                                <span className="text-[#1D2B27] font-medium">Saved: </span>
                                {row.saved || 'Unavailable'}
                              </div>
                              <div>
                                <span className="text-[#1D2B27] font-medium">AI Finding: </span>
                                {row.ai || 'Unavailable in current sources'}
                              </div>
                            </div>
                            {renderFieldEvidenceUrls(row.key)}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-4 space-y-2 text-xs">
                    <div className="font-semibold text-[#1D2B27]">
                      Unavailable / Missing Fields &amp; Research Notes
                    </div>
                    <div className="text-[#53645F]">
                      <strong className="text-[#1D2B27]">Unavailable Fields: </strong>
                      {reviewedMissing.length > 0 ? reviewedMissing.join(', ') : 'None flagged'}
                    </div>
                    {reviewedRawAi.sourceNotes && (
                      <div className="text-[#53645F]">
                        <strong className="text-[#1D2B27]">AI Source Assessment: </strong>
                        {reviewedRawAi.sourceNotes}
                      </div>
                    )}
                  </div>

                  <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-4 space-y-2 text-xs">
                    <div className="font-semibold text-[#1D2B27]">
                      Historical Selection Analytics &amp; Supporting Sources
                    </div>
                    {reviewedAnalytics ? (
                      <div className="space-y-1 text-[#53645F]">
                        <div>
                          <strong className="text-[#1D2B27]">Reporting Period:</strong>{' '}
                          {reviewedAnalytics.reportingPeriod} ·{' '}
                          <strong className="text-[#1D2B27]">Sample Size:</strong>{' '}
                          {reviewedAnalytics.sampleSize ?? 'Not disclosed'} ·{' '}
                          <strong className="text-[#1D2B27]">Origin:</strong>{' '}
                          {reviewedAnalytics.isSampleData ? 'Sample Data (Illustrative)' : 'Documented Source'}
                        </div>
                        <div>{reviewedAnalytics.sourceCoverageNote}</div>
                        <div>{reviewedAnalytics.dataLimitationsNote}</div>
                      </div>
                    ) : (
                      <div className="text-[#53645F]">
                        {reviewedRawAi.selectionStatisticsNote ||
                          'Historical aggregate selection analytics are unavailable in current sources.'}
                      </div>
                    )}
                  </div>
                </div>

                {/* Right Column: Editable Correction Form */}
                <div className="xl:col-span-5 bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-4 space-y-3 text-xs">
                  <div className="font-display text-sm font-semibold text-[#1D2B27]">
                    Review &amp; Correct Opportunity Details
                  </div>
                  <p className="text-[11px] text-[#53645F] leading-relaxed">
                    Leave unavailable fields blank so they are never shown as documented criteria. Saving locks modified fields against overwrite by future AI research runs.
                  </p>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">Role Title</label>
                    <input
                      type="text"
                      value={editForm.title}
                      onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">Location</label>
                      <input
                        type="text"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">Country</label>
                      <input
                        type="text"
                        value={editForm.country}
                        onChange={(e) => setEditForm({ ...editForm, country: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Official Opportunity Source URL
                    </label>
                    <input
                      type="url"
                      value={editForm.officialSourceUrl}
                      onChange={(e) =>
                        setEditForm({ ...editForm, officialSourceUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">Compensation</label>
                      <input
                        type="text"
                        placeholder="Unavailable if undisclosed"
                        value={editForm.compensationText}
                        onChange={(e) =>
                          setEditForm({ ...editForm, compensationText: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">Duration</label>
                      <input
                        type="text"
                        placeholder="e.g. 10–12 weeks"
                        value={editForm.durationText}
                        onChange={(e) => setEditForm({ ...editForm, durationText: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">
                        Application Deadline (Preserved)
                      </label>
                      <input
                        type="date"
                        value={editForm.applicationDeadline}
                        onChange={(e) =>
                          setEditForm({ ...editForm, applicationDeadline: e.target.value })
                        }
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">
                        Min CGPA (Optional)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        placeholder="Blank = unavailable"
                        value={editForm.minCgpa}
                        onChange={(e) => setEditForm({ ...editForm, minCgpa: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Allowed Academic Years (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Leave blank if unavailable"
                      value={editForm.allowedAcademicYears}
                      onChange={(e) =>
                        setEditForm({ ...editForm, allowedAcademicYears: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Eligible Degrees (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Leave blank if unavailable"
                      value={editForm.allowedDegrees}
                      onChange={(e) =>
                        setEditForm({ ...editForm, allowedDegrees: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Eligible Branches (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Leave blank if unavailable"
                      value={editForm.allowedBranches}
                      onChange={(e) =>
                        setEditForm({ ...editForm, allowedBranches: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Graduation Years (comma-separated)
                    </label>
                    <input
                      type="text"
                      placeholder="Leave blank if unavailable"
                      value={editForm.allowedGraduationYears}
                      onChange={(e) =>
                        setEditForm({ ...editForm, allowedGraduationYears: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Required Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={editForm.requiredSkillNames}
                      onChange={(e) =>
                        setEditForm({ ...editForm, requiredSkillNames: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Additional Eligibility Notes
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Enrolled in full-time degree program"
                      value={editForm.additionalNotes}
                      onChange={(e) =>
                        setEditForm({ ...editForm, additionalNotes: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-[#1D2B27] mb-1">
                        Opportunity Status
                      </label>
                      <select
                        value={editForm.status}
                        onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                      >
                        <option value="DRAFT">Draft</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="ARCHIVED">Archived</option>
                      </select>
                    </div>
                    {reviewedRecord && (
                      <div>
                        <label className="block font-medium text-[#1D2B27] mb-1">
                          Research Audit Status
                        </label>
                        <select
                          value={editForm.researchStatus}
                          onChange={(e) =>
                            setEditForm({ ...editForm, researchStatus: e.target.value })
                          }
                          className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                        >
                          <option value="NEEDS_CORRECTION">Needs Correction</option>
                          <option value="PENDING">Pending Review</option>
                          <option value="CACHED">Cached</option>
                          <option value="PUBLISHED">Published</option>
                        </select>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block font-medium text-[#1D2B27] mb-1">
                      Administrator Review Notes (Internal Audit Log)
                    </label>
                    <textarea
                      rows={2}
                      placeholder="Document correction rationale or source gaps..."
                      value={editForm.adminNotes}
                      onChange={(e) => setEditForm({ ...editForm, adminNotes: e.target.value })}
                      className="w-full px-3 py-2 bg-white border border-[#DCEAE5] rounded-lg"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={() => handleSaveOpportunityReview(false)}
                      className="flex-1 py-2.5 px-3 font-medium text-[#1D2B27] bg-white border border-[#DCEAE5] hover:border-[#35B6A4] rounded-lg cursor-pointer"
                    >
                      {savingReview ? 'Saving...' : 'Save & Lock Corrections'}
                    </button>
                    <button
                      type="button"
                      disabled={savingReview}
                      onClick={() => handleSaveOpportunityReview(true)}
                      className="flex-1 py-2.5 px-3 font-medium text-white bg-[#35B6A4] hover:bg-[#2A9C8C] rounded-lg cursor-pointer"
                    >
                      {savingReview ? 'Publishing...' : 'Approve & Publish'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Explicit Two-Step Deletion Confirmation Modal */}
      {deleteDialog && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D2B27]/45 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-confirm-title"
          onClick={closeDeleteDialog}
        >
          <div
            className="w-full max-w-md bg-white border border-[#DCEAE5] rounded-2xl p-6 shadow-xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#B42318] shrink-0" />
                <h3
                  id="delete-confirm-title"
                  className="font-display text-lg font-bold text-[#1D2B27]"
                >
                  {deleteDialog.type === 'opportunity'
                    ? 'Confirm Opportunity Deletion'
                    : 'Confirm Company Deletion'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeDeleteDialog}
                aria-label="Close deletion dialog"
                className="p-1 text-[#53645F] hover:text-[#1D2B27] rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {deleteDialog.type === 'opportunity' ? (
              <>
                <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-3.5 text-xs space-y-1">
                  <div className="font-semibold text-[#1D2B27]">
                    {deleteDialog.item.title}
                  </div>
                  <div className="text-[#53645F]">
                    Company: {deleteDialog.item.company?.name || 'Unknown'} · Status: {deleteDialog.item.status}
                  </div>
                </div>

                <p className="text-xs text-[#53645F] leading-relaxed">
                  Deleting this opportunity permanently removes it along with any associated saved bookmarks, tracked student applications, deadline reminders, opportunity-specific notifications, research records, and user reports. Unrelated companies and opportunities are preserved.
                </p>

                <label className="flex items-start gap-2.5 p-3 bg-[#FEF3F2] border border-[#FECDCA] rounded-xl text-xs text-[#912018] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={deleteConfirmedStep}
                    onChange={(e) => setDeleteConfirmedStep(e.target.checked)}
                    className="mt-0.5 accent-[#B42318]"
                  />
                  <span>
                    I confirm I want to permanently delete <strong>{deleteDialog.item.title}</strong> and its linked tracking/research records.
                  </span>
                </label>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    disabled={deletingItem}
                    onClick={closeDeleteDialog}
                    className="px-4 py-2 text-xs font-medium text-[#53645F] bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg hover:text-[#1D2B27] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!deleteConfirmedStep || deletingItem}
                    onClick={handleConfirmDelete}
                    className="px-4 py-2 text-xs font-medium text-white bg-[#B42318] hover:bg-[#912018] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg cursor-pointer"
                  >
                    {deletingItem ? 'Deleting...' : 'Permanently Delete'}
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="bg-[#F7FAF9] border border-[#DCEAE5] rounded-xl p-3.5 text-xs space-y-1">
                  <div className="font-semibold text-[#1D2B27]">{deleteDialog.item.name}</div>
                  <div className="text-[#53645F]">
                    {deleteDialog.item.industry} · {deleteDialog.item._count?.opportunities || 0} associated opportunities
                  </div>
                </div>

                {(deleteDialog.item._count?.opportunities || 0) > 0 ? (
                  <>
                    <div className="bg-[#FEF3F2] border border-[#FECDCA] rounded-xl p-3.5 text-xs text-[#912018] leading-relaxed">
                      <strong>Deletion blocked:</strong> {deleteDialog.item.name} currently has{' '}
                      {deleteDialog.item._count?.opportunities} associated{' '}
                      {deleteDialog.item._count?.opportunities === 1 ? 'opportunity' : 'opportunities'}.
                      Associated opportunities are never silently deleted — please delete or reassign them in the Opportunities tab first.
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={closeDeleteDialog}
                        className="px-4 py-2 text-xs font-medium text-[#1D2B27] bg-[#E8F7F3] rounded-lg cursor-pointer"
                      >
                        Close
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p className="text-xs text-[#53645F] leading-relaxed">
                      This company has 0 associated opportunities. Deleting it permanently removes the company record and its company-level sources.
                    </p>
                    <label className="flex items-start gap-2.5 p-3 bg-[#FEF3F2] border border-[#FECDCA] rounded-xl text-xs text-[#912018] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={deleteConfirmedStep}
                        onChange={(e) => setDeleteConfirmedStep(e.target.checked)}
                        className="mt-0.5 accent-[#B42318]"
                      />
                      <span>
                        I confirm I want to permanently delete <strong>{deleteDialog.item.name}</strong>.
                      </span>
                    </label>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={deletingItem}
                        onClick={closeDeleteDialog}
                        className="px-4 py-2 text-xs font-medium text-[#53645F] bg-[#F7FAF9] border border-[#DCEAE5] rounded-lg hover:text-[#1D2B27] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={!deleteConfirmedStep || deletingItem}
                        onClick={handleConfirmDelete}
                        className="px-4 py-2 text-xs font-medium text-white bg-[#B42318] hover:bg-[#912018] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg cursor-pointer"
                      >
                        {deletingItem ? 'Deleting...' : 'Permanently Delete Company'}
                      </button>
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
