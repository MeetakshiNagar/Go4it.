import crypto from 'crypto';
import { prisma, safeJsonParse } from '../../db/prisma.js';
import { AzureFoundryResearchProvider } from './providers/azureFoundryProvider.js';
import { NoopResearchProvider } from './providers/noopProvider.js';

export function getActiveResearchProvider() {
  const providerKey = (process.env.AI_RESEARCH_PROVIDER || 'azure-ai-foundry').trim().toLowerCase();
  if (providerKey === 'noop') {
    return new NoopResearchProvider();
  }
  return new AzureFoundryResearchProvider();
}

export function getProviderRegistryStatus() {
  const azure = new AzureFoundryResearchProvider();
  const active = getActiveResearchProvider();
  const missingEnvVars = azure.getMissingConfigFields();

  return {
    activeProvider: active.name,
    providers: [
      {
        name: azure.name,
        configured: azure.isConfigured(),
        deploymentName: azure.deployment || null,
        missingEnvVars,
        description:
          'Primary Azure AI Foundry GPT-4.1-mini research provider (uses AZURE_AI_FOUNDRY_ENDPOINT, AZURE_AI_FOUNDRY_API_KEY, AZURE_AI_FOUNDRY_DEPLOYMENT).',
      },
    ],
  };
}

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '').toLowerCase();
}

function classifySources(company, opportunity) {
  const generalUrlsSet = new Set();
  const specificSources = [];
  const generalSources = [];

  const companyCareersNorm = normalizeUrl(company.careersPageUrl);
  const companyWebsiteNorm = normalizeUrl(company.websiteUrl);

  if (company.careersPageUrl) {
    generalUrlsSet.add(company.careersPageUrl);
    generalSources.push({
      title: `${company.name} Careers Portal`,
      sourceUrl: company.careersPageUrl,
      sourceType: 'GENERAL_COMPANY_CAREERS',
      scope: 'GENERAL_COMPANY',
      reportingPeriod: null,
      excerpt: null,
    });
  }

  for (const src of company.researchSources || []) {
    if (src.opportunityId) continue;
    generalSources.push({
      title: src.title,
      sourceUrl: src.sourceUrl,
      sourceType: src.sourceType,
      scope: 'GENERAL_COMPANY',
      reportingPeriod: src.reportingPeriod || null,
      excerpt: src.excerpt || null,
    });
  }

  if (opportunity?.officialSourceUrl) {
    const oppNorm = normalizeUrl(opportunity.officialSourceUrl);
    const isActuallyGeneralCareers =
      oppNorm === companyCareersNorm || oppNorm === companyWebsiteNorm;

    if (isActuallyGeneralCareers) {
      generalSources.push({
        title: `${opportunity.title} — Linked Careers Page (General)`,
        sourceUrl: opportunity.officialSourceUrl,
        sourceType: 'GENERAL_COMPANY_CAREERS',
        scope: 'GENERAL_COMPANY',
        reportingPeriod: null,
        excerpt: 'URL matches general company careers/website rather than a vacancy-specific page.',
      });
    } else {
      specificSources.push({
        title: `${opportunity.title} — Official Opportunity URL`,
        sourceUrl: opportunity.officialSourceUrl,
        sourceType: 'OFFICIAL_OPPORTUNITY_PAGE',
        scope: 'SPECIFIC_OPPORTUNITY',
        reportingPeriod: null,
        excerpt: null,
      });
    }
  }

  for (const src of opportunity?.researchSources || []) {
    const srcNorm = normalizeUrl(src.sourceUrl);
    const isGeneral = srcNorm === companyCareersNorm || srcNorm === companyWebsiteNorm;
    const entry = {
      title: src.title,
      sourceUrl: src.sourceUrl,
      sourceType: src.sourceType,
      scope: isGeneral ? 'GENERAL_COMPANY' : 'SPECIFIC_OPPORTUNITY',
      reportingPeriod: src.reportingPeriod || null,
      excerpt: src.excerpt || null,
    };
    if (isGeneral) {
      generalSources.push(entry);
    } else {
      specificSources.push(entry);
    }
  }

  const dedupeByUrl = (list) => {
    const seen = new Set();
    return list.filter((item) => {
      const key = item.sourceUrl;
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  };

  const dedupedSpecific = dedupeByUrl(specificSources);
  const dedupedGeneral = dedupeByUrl(generalSources);

  return {
    specificSources: dedupedSpecific,
    generalSources: dedupedGeneral,
    specificOpportunityUrls: dedupedSpecific.map((s) => s.sourceUrl),
    generalCompanyUrls: dedupedGeneral.map((s) => s.sourceUrl),
    allUrls: Array.from(
      new Set([...dedupedSpecific.map((s) => s.sourceUrl), ...dedupedGeneral.map((s) => s.sourceUrl)])
    ),
  };
}

function compareArrays(manualArr, aiArr) {
  const m = Array.isArray(manualArr) ? manualArr.map((v) => String(v).trim().toLowerCase()).filter(Boolean) : [];
  const a = Array.isArray(aiArr) ? aiArr.map((v) => String(v).trim().toLowerCase()).filter(Boolean) : [];
  if (m.length === 0) return { hasManual: false, hasAi: a.length > 0, matches: true };
  if (a.length === 0) return { hasManual: true, hasAi: false, matches: false };
  const mSet = new Set(m);
  const aSet = new Set(a);
  const allCovered = m.every((x) => aSet.has(x)) && a.every((x) => mSet.has(x));
  return { hasManual: true, hasAi: true, matches: allCovered };
}

export function detectOpportunityInconsistencies(opportunity, aiPayload) {
  if (!opportunity || !aiPayload) return [];
  const issues = [];
  const elig = opportunity.eligibility || {};
  const aiElig = aiPayload.eligibilitySummary || {};

  const allowedAcademicYears = safeJsonParse(elig.allowedAcademicYearsJson, []);
  const allowedDegrees = safeJsonParse(elig.allowedDegreesJson, []);
  const allowedBranches = safeJsonParse(elig.allowedBranchesJson, []);
  const allowedGraduationYears = safeJsonParse(elig.allowedGraduationYearsJson, []);

  const checkArrayField = (fieldKey, label, manualVal, aiVal) => {
    const cmp = compareArrays(manualVal, aiVal);
    if (cmp.hasManual && !cmp.hasAi) {
      issues.push({
        field: fieldKey,
        label,
        severity: 'UNCONFIRMED_MANUAL',
        manualValue: manualVal,
        aiValue: null,
        message: `Manually entered ${label} (${manualVal.join(', ')}) could not be confirmed by AI research (currently unavailable in sources).`,
      });
    } else if (cmp.hasManual && cmp.hasAi && !cmp.matches) {
      issues.push({
        field: fieldKey,
        label,
        severity: 'MISMATCH',
        manualValue: manualVal,
        aiValue: aiVal,
        message: `Manually entered ${label} (${manualVal.join(', ')}) differs from AI finding (${aiVal.join(', ')}).`,
      });
    }
  };

  checkArrayField('academicYears', 'Academic Years', allowedAcademicYears, aiElig.academicYears);
  checkArrayField('degrees', 'Eligible Degrees', allowedDegrees, aiElig.degrees);
  checkArrayField('branches', 'Eligible Branches', allowedBranches, aiElig.branches);
  checkArrayField(
    'graduationYears',
    'Graduation Years',
    allowedGraduationYears,
    aiElig.graduationYears
  );

  if (elig.minCgpa !== null && elig.minCgpa !== undefined) {
    if (aiElig.minCgpa === null || aiElig.minCgpa === undefined) {
      issues.push({
        field: 'minCgpa',
        label: 'Minimum CGPA',
        severity: 'UNCONFIRMED_MANUAL',
        manualValue: `${elig.minCgpa} / ${elig.cgpaScale || '10.0'}`,
        aiValue: null,
        message: `Manually entered Minimum CGPA (${elig.minCgpa}) is not confirmed in AI-researched sources (unavailable).`,
      });
    } else if (Number(elig.minCgpa) !== Number(aiElig.minCgpa)) {
      issues.push({
        field: 'minCgpa',
        label: 'Minimum CGPA',
        severity: 'MISMATCH',
        manualValue: elig.minCgpa,
        aiValue: aiElig.minCgpa,
        message: `Manually entered Minimum CGPA (${elig.minCgpa}) differs from AI finding (${aiElig.minCgpa}).`,
      });
    }
  }

  if (opportunity.compensationText && !aiPayload.compensationText) {
    issues.push({
      field: 'compensationText',
      label: 'Compensation',
      severity: 'UNCONFIRMED_MANUAL',
      manualValue: opportunity.compensationText,
      aiValue: null,
      message: 'Manually entered compensation is not confirmed in AI-researched sources.',
    });
  }

  if (opportunity.applicationDeadline && aiPayload.applicationDeadline) {
    const manualDateStr = new Date(opportunity.applicationDeadline).toISOString().slice(0, 10);
    if (!String(aiPayload.applicationDeadline).includes(manualDateStr)) {
      issues.push({
        field: 'applicationDeadline',
        label: 'Application Deadline',
        severity: 'MISMATCH',
        manualValue: manualDateStr,
        aiValue: aiPayload.applicationDeadline,
        message: `Manually entered application deadline (${manualDateStr}) differs from AI finding (${aiPayload.applicationDeadline}). Preserving user-entered deadline unless corrected by admin.`,
      });
    }
  }

  return issues;
}

/**
 * Modular 8-step Company Research Workflow:
 * 1. Check existing company/opportunity data & prior admin corrections
 * 2. Identify missing/incomplete/outdated fields
 * 3. Check cache to avoid duplicate research requests
 * 4. Classify specific official opportunity URLs vs general company careers URLs
 * 5. Structure info via Azure AI Foundry provider (never inventing facts or overwriting manual data)
 * 6. Detect inconsistencies between manually entered data and AI findings
 * 7. Preserve any prior administrator corrections so they are never silently overwritten
 * 8. Store ResearchRecord as PENDING (for pre-publication review) or PUBLISHED if fully corroborated
 */
export async function runCompanyResearchWorkflow({ companyId, opportunityId = null, forceRefresh = false }) {
  if (!opportunityId) {
    const err = new Error('Research auditing is available exclusively for opportunities. Select an opportunity to run an audit.');
    err.statusCode = 400;
    err.code = 'OPPORTUNITY_REQUIRED';
    throw err;
  }

  const company = await prisma.company.findUnique({
    where: { id: companyId },
    include: { researchSources: true },
  });

  if (!company) {
    const err = new Error('Company not found.');
    err.statusCode = 404;
    throw err;
  }

  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    include: {
      eligibility: true,
      skills: { include: { skill: true } },
      researchSources: true,
      analytics: true,
    },
  });

  if (!opportunity) {
    const err = new Error('Opportunity not found.');
    err.statusCode = 404;
    throw err;
  }

  if (opportunity.companyId !== company.id) {
    const err = new Error('Opportunity does not belong to the specified company.');
    err.statusCode = 400;
    throw err;
  }

  const provider = getActiveResearchProvider();
  const cacheSeed = `${provider.name}:${company.id}:${opportunity?.id || 'company-level'}:${new Date()
    .toISOString()
    .slice(0, 10)}`;
  const cacheKey = crypto.createHash('sha256').update(cacheSeed).digest('hex').slice(0, 32);

  if (!forceRefresh) {
    const cached = await prisma.researchRecord.findUnique({ where: { cacheKey } });
    if (cached) {
      return { record: cached, fromCache: true };
    }
  }

  // Load any prior admin corrections for this opportunity/company so they are NEVER overwritten
  const priorRecord = await prisma.researchRecord.findFirst({
    where: opportunity?.id ? { opportunityId: opportunity.id } : { companyId: company.id, opportunityId: null },
    orderBy: { updatedAt: 'desc' },
  });
  const priorPayload = safeJsonParse(priorRecord?.extractedPayloadJson, {});
  const preservedAdminCorrections = priorPayload?._adminCorrections || null;

  // Step 2: Identify missing or incomplete fields honestly without fabricating
  const missingFields = [];
  if (!company.careersPageUrl) missingFields.push('company.careersPageUrl');
  if (opportunity) {
    if (!opportunity.compensationText) missingFields.push('compensationText');
    if (!opportunity.applicationDeadline) missingFields.push('applicationDeadline');
    if (!opportunity.eligibility?.minCgpa) missingFields.push('minCgpa');
    if (!opportunity.analytics || opportunity.analytics.length === 0) {
      missingFields.push('aggregateSelectionAnalytics');
    }
  }

  // Step 4: Classify specific official opportunity URLs vs general company careers pages
  const classifiedSources = classifySources(company, opportunity);

  // Step 5: Structure using Azure AI Foundry provider
  const result = await provider.structureRetrievedText({
    companyName: company.name,
    roleTitle: opportunity?.title || null,
    sourceUrl: classifiedSources.specificOpportunityUrls[0] || null,
    specificOpportunityUrls: classifiedSources.specificOpportunityUrls,
    generalCompanyUrls: classifiedSources.generalCompanyUrls,
    sourceUrls: classifiedSources.allUrls,
    sourceRecords: [...classifiedSources.specificSources, ...classifiedSources.generalSources],
    rawText: opportunity?.description || company.description,
    existingData: {
      compensationText: opportunity?.compensationText || null,
      durationText: opportunity?.durationText || null,
      applicationDeadline: opportunity?.applicationDeadline || null,
      eligibility: opportunity?.eligibility
        ? {
            allowedAcademicYears: safeJsonParse(opportunity.eligibility.allowedAcademicYearsJson, []),
            allowedDegrees: safeJsonParse(opportunity.eligibility.allowedDegreesJson, []),
            allowedBranches: safeJsonParse(opportunity.eligibility.allowedBranchesJson, []),
            allowedGraduationYears: safeJsonParse(opportunity.eligibility.allowedGraduationYearsJson, []),
            minCgpa: opportunity.eligibility.minCgpa,
            cgpaScale: opportunity.eligibility.cgpaScale,
            additionalNotes: opportunity.eligibility.additionalNotes,
          }
        : null,
      requiredSkills: (opportunity?.skills || []).map((os) => os.skill?.name).filter(Boolean),
      hasAnalytics: Boolean(opportunity?.analytics?.length),
    },
  });

  // Step 6: Detect inconsistencies between manually entered opportunity details and AI findings
  const inconsistencies = detectOpportunityInconsistencies(opportunity, result.structuredPayload);
  const combinedMissing = Array.from(new Set([...missingFields, ...(result.missingFields || [])]));

  // Merge preserved admin corrections without overwriting them
  const mergedPayload = {
    ...result.structuredPayload,
    _sourceClassification: {
      specificSources: classifiedSources.specificSources,
      generalSources: classifiedSources.generalSources,
      hasSpecificOpportunitySource: classifiedSources.specificSources.length > 0,
    },
    _inconsistencies: inconsistencies,
    _rawAiFindings: result.structuredPayload,
    _adminCorrections: preservedAdminCorrections || null,
  };

  // Require admin review before marking PUBLISHED when there are inconsistencies, missing fields, or no specific vacancy URL
  const needsAttention =
    inconsistencies.length > 0 ||
    classifiedSources.specificSources.length === 0 ||
    combinedMissing.length > 0;

  const nextStatus = preservedAdminCorrections
    ? priorRecord?.status || 'PENDING'
    : needsAttention
    ? 'NEEDS_CORRECTION'
    : 'PUBLISHED';

  const recordData = {
    companyId: company.id,
    opportunityId: opportunity?.id || null,
    providerName: provider.name,
    querySummary: opportunity
      ? `Azure AI Foundry (${provider.deployment || provider.name}) source audit for ${opportunity.title}`
      : `Azure AI Foundry (${provider.deployment || provider.name}) audit for ${company.name}`,
    cacheKey,
    status: nextStatus,
    extractedPayloadJson: JSON.stringify(mergedPayload),
    sourceUrlsJson: JSON.stringify(classifiedSources.allUrls),
    missingFieldsJson: JSON.stringify(combinedMissing),
    retrievedAt: new Date(),
    publishedAt: nextStatus === 'PUBLISHED' ? new Date() : null,
    adminNotes: priorRecord?.adminNotes || null,
  };

  const record = await prisma.researchRecord.upsert({
    where: { cacheKey },
    update: recordData,
    create: recordData,
  });

  return { record, fromCache: false };
}
