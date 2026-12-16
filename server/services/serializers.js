import { safeJsonParse } from '../db/prisma.js';

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '').toLowerCase();
}

export function serializeResearchRecord(rec) {
  if (!rec) return null;
  const extractedPayload = safeJsonParse(rec.extractedPayloadJson, {});
  const sourceUrls = safeJsonParse(rec.sourceUrlsJson, []);
  const missingFields = safeJsonParse(rec.missingFieldsJson, []);

  return {
    id: rec.id,
    companyId: rec.companyId,
    opportunityId: rec.opportunityId,
    company: rec.company || undefined,
    opportunity: rec.opportunity || undefined,
    providerName: rec.providerName,
    querySummary: rec.querySummary,
    cacheKey: rec.cacheKey,
    status: rec.status,
    extractedPayload,
    sourceUrls,
    missingFields,
    sourceClassification: extractedPayload?._sourceClassification || null,
    inconsistencies: Array.isArray(extractedPayload?._inconsistencies)
      ? extractedPayload._inconsistencies
      : [],
    adminCorrections: extractedPayload?._adminCorrections || null,
    rawAiFindings: extractedPayload?._rawAiFindings || extractedPayload,
    fieldEvidence: extractedPayload?.fieldEvidence || {},
    retrievedAt: rec.retrievedAt,
    publishedAt: rec.publishedAt,
    reviewedByUserId: rec.reviewedByUserId,
    adminNotes: rec.adminNotes,
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}

function buildFieldProvenance({ opp, eligibility, latestResearch }) {
  if (opp.isSampleData) {
    return {
      dataOrigin: 'SAMPLE_DATA',
      label: 'Illustrative Sample Data',
      hasSpecificOpportunityUrl: Boolean(opp.officialSourceUrl),
      fields: {
        academicYears: eligibility?.allowedAcademicYears?.length ? 'SAMPLE_DATA' : 'UNAVAILABLE',
        degrees: eligibility?.allowedDegrees?.length ? 'SAMPLE_DATA' : 'UNAVAILABLE',
        branches: eligibility?.allowedBranches?.length ? 'SAMPLE_DATA' : 'UNAVAILABLE',
        graduationYears: eligibility?.allowedGraduationYears?.length ? 'SAMPLE_DATA' : 'UNAVAILABLE',
        minCgpa: eligibility?.minCgpa != null ? 'SAMPLE_DATA' : 'UNAVAILABLE',
        compensationText: opp.compensationText ? 'SAMPLE_DATA' : 'UNAVAILABLE',
        applicationDeadline: opp.applicationDeadline ? 'SAMPLE_DATA' : 'UNAVAILABLE',
      },
      inconsistencies: [],
      unavailableFields: [],
      lastResearchAt: null,
      providerName: null,
    };
  }

  const parsedRec = latestResearch ? serializeResearchRecord(latestResearch) : null;
  const aiElig = parsedRec?.rawAiFindings?.eligibilitySummary || {};
  const correctedFields = new Set(parsedRec?.adminCorrections?.correctedFields || []);
  const unavailableSet = new Set(parsedRec?.missingFields || []);

  const hasNonEmpty = (val) => {
    if (Array.isArray(val)) return val.length > 0;
    return val !== null && val !== undefined && String(val).trim() !== '';
  };

  const resolveFieldStatus = (fieldKey, manualVal, aiVal) => {
    if (!hasNonEmpty(manualVal)) return 'UNAVAILABLE';
    if (correctedFields.has(fieldKey)) return 'ADMIN_CORRECTED';
    if (hasNonEmpty(aiVal) && !unavailableSet.has(fieldKey)) return 'AI_RESEARCHED';
    return 'USER_PROVIDED_UNCONFIRMED';
  };

  const companyCareersNorm = normalizeUrl(opp.company?.careersPageUrl);
  const companySiteNorm = normalizeUrl(opp.company?.websiteUrl);
  const oppUrlNorm = normalizeUrl(opp.officialSourceUrl);
  const hasSpecificOpportunityUrl =
    Boolean(opp.officialSourceUrl) &&
    oppUrlNorm !== companyCareersNorm &&
    oppUrlNorm !== companySiteNorm;

  const dataOrigin = parsedRec
    ? parsedRec.status === 'PUBLISHED'
      ? 'AI_REVIEWED'
      : 'REVIEW_PENDING'
    : 'USER_PROVIDED';

  return {
    dataOrigin,
    label:
      dataOrigin === 'AI_REVIEWED'
        ? 'AI-Researched & Reviewed'
        : dataOrigin === 'REVIEW_PENDING'
        ? 'Research Audit Pending Review'
        : 'User-Provided (Unconfirmed by AI Research)',
    hasSpecificOpportunityUrl,
    fields: {
      academicYears: resolveFieldStatus('academicYears', eligibility?.allowedAcademicYears, aiElig.academicYears),
      degrees: resolveFieldStatus('degrees', eligibility?.allowedDegrees, aiElig.degrees),
      branches: resolveFieldStatus('branches', eligibility?.allowedBranches, aiElig.branches),
      graduationYears: resolveFieldStatus(
        'graduationYears',
        eligibility?.allowedGraduationYears,
        aiElig.graduationYears
      ),
      minCgpa: resolveFieldStatus('minCgpa', eligibility?.minCgpa, aiElig.minCgpa),
      compensationText: resolveFieldStatus(
        'compensationText',
        opp.compensationText,
        parsedRec?.rawAiFindings?.compensationText
      ),
      durationText: resolveFieldStatus(
        'durationText',
        opp.durationText,
        parsedRec?.rawAiFindings?.durationText
      ),
      requiredSkills: resolveFieldStatus(
        'requiredSkills',
        (opp.skills || []).map((os) => os.skill?.name).filter(Boolean),
        parsedRec?.rawAiFindings?.requiredSkills
      ),
      applicationDeadline: resolveFieldStatus(
        'applicationDeadline',
        opp.applicationDeadline,
        parsedRec?.rawAiFindings?.applicationDeadline
      ),
    },
    inconsistencies: parsedRec?.inconsistencies || [],
    unavailableFields: parsedRec?.missingFields || [],
    sourceClassification: parsedRec?.sourceClassification || null,
    fieldEvidence: parsedRec?.fieldEvidence || {},
    lastResearchAt: parsedRec?.retrievedAt || null,
    providerName: parsedRec?.providerName || null,
    researchStatus: parsedRec?.status || null,
  };
}

export function serializeOpportunity(opp, { includeAdminResearch = true } = {}) {
  if (!opp) return null;

  const latestResearch =
    Array.isArray(opp.researchRecords) && opp.researchRecords.length > 0
      ? opp.researchRecords[0]
      : null;

  const parsedRec = latestResearch ? serializeResearchRecord(latestResearch) : null;
  const adminCorrectedSet = new Set(parsedRec?.adminCorrections?.correctedFields || []);
  const unconfirmedSet = new Set();

  if (!includeAdminResearch && !opp.isSampleData && parsedRec && parsedRec.status !== 'PUBLISHED') {
    for (const inc of parsedRec.inconsistencies || []) {
      if (inc?.field && !adminCorrectedSet.has(inc.field)) {
        unconfirmedSet.add(inc.field);
      }
    }
  }

  const rawEligibility = opp.eligibility
    ? {
        id: opp.eligibility.id,
        allowedAcademicYears: safeJsonParse(opp.eligibility.allowedAcademicYearsJson, []),
        allowedDegrees: safeJsonParse(opp.eligibility.allowedDegreesJson, []),
        allowedBranches: safeJsonParse(opp.eligibility.allowedBranchesJson, []),
        allowedGraduationYears: safeJsonParse(opp.eligibility.allowedGraduationYearsJson, []),
        minCgpa: opp.eligibility.minCgpa,
        cgpaScale: opp.eligibility.cgpaScale,
        additionalNotes: opp.eligibility.additionalNotes,
      }
    : null;

  const eligibility = rawEligibility
    ? {
        ...rawEligibility,
        allowedAcademicYears: unconfirmedSet.has('academicYears')
          ? []
          : rawEligibility.allowedAcademicYears,
        allowedDegrees: unconfirmedSet.has('degrees') ? [] : rawEligibility.allowedDegrees,
        allowedBranches: unconfirmedSet.has('branches') ? [] : rawEligibility.allowedBranches,
        allowedGraduationYears: unconfirmedSet.has('graduationYears')
          ? []
          : rawEligibility.allowedGraduationYears,
        minCgpa: unconfirmedSet.has('minCgpa') ? null : rawEligibility.minCgpa,
        cgpaScale: unconfirmedSet.has('minCgpa') ? null : rawEligibility.cgpaScale,
      }
    : null;

  const requiredSkills = [];
  const preferredSkills = [];
  if (Array.isArray(opp.skills)) {
    for (const os of opp.skills) {
      if (!os.skill) continue;
      if (os.requirementLevel === 'PREFERRED') {
        preferredSkills.push({ id: os.skill.id, name: os.skill.name, category: os.skill.category });
      } else {
        requiredSkills.push({ id: os.skill.id, name: os.skill.name, category: os.skill.category });
      }
    }
  }

  const base = {
    id: opp.id,
    companyId: opp.companyId,
    company: opp.company || null,
    title: opp.title,
    slug: opp.slug,
    opportunityType: opp.opportunityType,
    roleCategory: opp.roleCategory,
    location: opp.location,
    country: opp.country,
    isIndia: opp.isIndia,
    isInternational: opp.isInternational,
    workMode: opp.workMode,
    description: opp.description,
    officialSourceUrl: opp.officialSourceUrl,
    compensationText: unconfirmedSet.has('compensationText') ? null : opp.compensationText,
    durationText: opp.durationText,
    applicationDeadline: unconfirmedSet.has('applicationDeadline')
      ? null
      : opp.applicationDeadline,
    recruitmentStages: safeJsonParse(opp.recruitmentStagesJson, []),
    status: opp.status,
    isSampleData: opp.isSampleData,
    postedAt: opp.postedAt,
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
    eligibility,
    requiredSkills,
    preferredSkills,
    researchSources: opp.researchSources || [],
    analytics: Array.isArray(opp.analytics) ? opp.analytics.map(serializeAnalytics) : [],
  };

  if (!includeAdminResearch) {
    return base;
  }

  return {
    ...base,
    researchRecords: Array.isArray(opp.researchRecords)
      ? opp.researchRecords.map(serializeResearchRecord)
      : [],
    provenance: buildFieldProvenance({ opp, eligibility: rawEligibility, latestResearch }),
  };
}

export function serializeAnalytics(record) {
  if (!record) return null;
  return {
    id: record.id,
    opportunityId: record.opportunityId,
    opportunity: record.opportunity
      ? {
          id: record.opportunity.id,
          title: record.opportunity.title,
          slug: record.opportunity.slug,
          opportunityType: record.opportunity.opportunityType,
          location: record.opportunity.location,
          company: record.opportunity.company || null,
        }
      : undefined,
    reportingPeriod: record.reportingPeriod,
    sampleSize: record.sampleSize,
    sourceCoverageNote: record.sourceCoverageNote,
    dataLimitationsNote: record.dataLimitationsNote,
    isSampleData: record.isSampleData,
    academicYearBreakdown: safeJsonParse(record.academicYearBreakdownJson, []),
    degreeBranchBreakdown: safeJsonParse(record.degreeBranchBreakdownJson, []),
    collegeBreakdown: safeJsonParse(record.collegeBreakdownJson, []),
    graduationYearBreakdown: safeJsonParse(record.graduationYearBreakdownJson, []),
    cgpaDistribution: safeJsonParse(record.cgpaDistributionJson, null),
    topSkillsBreakdown: safeJsonParse(record.topSkillsBreakdownJson, []),
    cpRatingsSummary: safeJsonParse(record.cpRatingsSummaryJson, null),
    experienceBreakdown: safeJsonParse(record.experienceBreakdownJson, []),
    historicalTrend: safeJsonParse(record.historicalTrendJson, []),
    updatedAt: record.updatedAt,
  };
}

export function serializeUserProfile(profile) {
  if (!profile) return null;
  return {
    id: profile.id,
    userId: profile.userId,
    academicYear: profile.academicYear,
    degree: profile.degree,
    branch: profile.branch,
    college: profile.college,
    graduationYear: profile.graduationYear,
    cgpa: profile.cgpa,
    gradingScale: profile.gradingScale,
    experienceSummary: profile.experienceSummary,
    internshipsCount: profile.internshipsCount,
    projectsSummary: profile.projectsSummary,
    achievements: profile.achievements,
    codeforcesHandle: profile.codeforcesHandle,
    codeforcesRating: profile.codeforcesRating,
    leetcodeHandle: profile.leetcodeHandle,
    leetcodeSolved: profile.leetcodeSolved,
    preferredRoles: safeJsonParse(profile.preferredRoles, []),
    preferredLocations: safeJsonParse(profile.preferredLocations, []),
    preferredWorkModes: safeJsonParse(profile.preferredWorkModes, []),
    careerGoals: profile.careerGoals,
    resumeFileName: profile.resumeFileName,
    resumeUpdatedAt: profile.resumeUpdatedAt,
    skills: Array.isArray(profile.skills)
      ? profile.skills.map((us) => ({
          id: us.skill?.id || us.skillId,
          name: us.skill?.name || '',
          category: us.skill?.category || 'General',
          proficiency: us.proficiency,
        }))
      : [],
    updatedAt: profile.updatedAt,
  };
}
