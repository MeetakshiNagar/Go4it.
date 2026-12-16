import { z } from 'zod';
import { prisma, safeJsonParse } from '../db/prisma.js';
import {
  detectOpportunityInconsistencies,
  getProviderRegistryStatus,
  runCompanyResearchWorkflow,
} from '../services/research/companyResearchService.js';
import { syncRemindersWhenDeadlineChanges } from '../services/reminderService.js';
import { serializeOpportunity, serializeResearchRecord } from '../services/serializers.js';

const httpUrlSchema = z
  .string()
  .url()
  .refine((val) => /^https?:\/\//i.test(val), 'URL must start with http:// or https://');

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 70);
}

function normalizeOptionalText(val) {
  if (val === null || val === undefined) return null;
  const trimmed = String(val).trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseOptionalDate(val) {
  if (val === null || val === undefined) return { valid: true, date: null };
  const trimmed = String(val).trim();
  if (!trimmed) return { valid: true, date: null };
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return { valid: false, date: null };
  return { valid: true, date: d };
}

const adminOppInclude = {
  company: true,
  eligibility: true,
  skills: { include: { skill: true } },
  researchSources: true,
  researchRecords: { orderBy: { updatedAt: 'desc' } },
  analytics: true,
};

export async function getAdminOverview(_req, res) {
  try {
    const [companies, opportunities, sources, researchRecords, reports] = await Promise.all([
      prisma.company.findMany({
        include: { _count: { select: { opportunities: true, researchSources: true } } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.opportunity.findMany({
        include: adminOppInclude,
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.researchSource.findMany({
        include: {
          company: { select: { id: true, name: true } },
          opportunity: { select: { id: true, title: true } },
        },
        orderBy: { retrievedAt: 'desc' },
      }),
      prisma.researchRecord.findMany({
        include: {
          company: { select: { id: true, name: true } },
          opportunity: { select: { id: true, title: true, status: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.userReport.findMany({
        include: {
          company: { select: { id: true, name: true } },
          opportunity: { select: { id: true, title: true } },
          user: { select: { id: true, name: true, email: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return res.json({
      companies,
      opportunities: opportunities.map(serializeOpportunity),
      sources,
      researchRecords: researchRecords.map(serializeResearchRecord),
      reports,
      researchProviders: getProviderRegistryStatus(),
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    return res.status(500).json({ error: 'Failed to load admin overview.' });
  }
}

export async function createCompany(req, res) {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(120),
      industry: z.string().trim().min(2).max(120),
      headquarters: z.string().trim().min(2).max(120),
      websiteUrl: httpUrlSchema,
      careersPageUrl: httpUrlSchema,
      description: z.string().trim().min(10).max(2000),
      isSampleData: z.boolean().optional().default(false),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid company data.' });
    }

    const baseSlug = slugify(parsed.data.name);
    const slug = `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const company = await prisma.company.create({
      data: { ...parsed.data, slug },
    });

    return res.status(201).json({ company });
  } catch (err) {
    console.error('Create company error:', err);
    return res.status(500).json({ error: 'Failed to create company (ensure company name is unique).' });
  }
}

export async function updateCompany(req, res) {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(120).optional(),
      industry: z.string().trim().min(2).max(120).optional(),
      headquarters: z.string().trim().min(2).max(120).optional(),
      websiteUrl: httpUrlSchema.optional(),
      careersPageUrl: httpUrlSchema.optional(),
      description: z.string().trim().min(10).max(2000).optional(),
      isSampleData: z.boolean().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid company update.' });
    }

    const company = await prisma.company.update({
      where: { id: req.params.id },
      data: parsed.data,
    });

    return res.json({ company });
  } catch (err) {
    console.error('Update company error:', err);
    return res.status(500).json({ error: 'Failed to update company.' });
  }
}

export async function createOpportunity(req, res) {
  try {
    const schema = z.object({
      companyId: z.string().min(1),
      title: z.string().trim().min(3).max(160),
      opportunityType: z.enum(['INTERNSHIP', 'FULL_TIME']),
      roleCategory: z.string().trim().min(2).max(100),
      location: z.string().trim().max(120).nullable().optional(),
      country: z.string().trim().min(2).max(80),
      isIndia: z.boolean().default(false),
      isInternational: z.boolean().default(true),
      workMode: z.enum(['ONSITE', 'HYBRID', 'REMOTE']),
      description: z.string().trim().max(4000).nullable().optional(),
      officialSourceUrl: httpUrlSchema,
      compensationText: z.string().trim().max(200).nullable().optional(),
      durationText: z.string().trim().max(150).nullable().optional(),
      applicationDeadline: z.string().nullable().optional(),
      recruitmentStages: z.array(z.string().max(200)).optional().default([]),
      status: z.enum(['PUBLISHED', 'DRAFT', 'ARCHIVED']).optional().default('DRAFT'),
      isSampleData: z.boolean().optional().default(false),
      eligibility: z
        .object({
          allowedAcademicYears: z.array(z.string()).optional().default([]),
          allowedDegrees: z.array(z.string()).optional().default([]),
          allowedBranches: z.array(z.string()).optional().default([]),
          allowedGraduationYears: z.array(z.number().int()).optional().default([]),
          minCgpa: z.number().nullable().optional(),
          cgpaScale: z.string().nullable().optional(),
          additionalNotes: z.string().nullable().optional(),
        })
        .optional(),
      requiredSkillNames: z.array(z.string()).optional().default([]),
      preferredSkillNames: z.array(z.string()).optional().default([]),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid opportunity data.' });
    }

    const d = parsed.data;
    const deadlineParsed = parseOptionalDate(d.applicationDeadline);
    if (!deadlineParsed.valid) {
      return res.status(400).json({ error: 'Invalid application deadline date.' });
    }

    const cleanLocation = normalizeOptionalText(d.location);
    const cleanDescription = normalizeOptionalText(d.description);
    const cleanCompensation = normalizeOptionalText(d.compensationText);
    const cleanDuration = normalizeOptionalText(d.durationText);

    const slug = `${slugify(d.title)}-${Date.now().toString(36).slice(-4)}`;

    const created = await prisma.opportunity.create({
      data: {
        companyId: d.companyId,
        title: d.title,
        slug,
        opportunityType: d.opportunityType,
        roleCategory: d.roleCategory,
        location: cleanLocation,
        country: d.country,
        isIndia: d.isIndia,
        isInternational: d.isInternational,
        workMode: d.workMode,
        description: cleanDescription,
        officialSourceUrl: d.officialSourceUrl,
        compensationText: cleanCompensation,
        durationText: cleanDuration,
        applicationDeadline: deadlineParsed.date,
        recruitmentStagesJson: JSON.stringify(d.recruitmentStages || []),
        status: d.status,
        isSampleData: d.isSampleData,
        eligibility: d.eligibility
          ? {
              create: {
                allowedAcademicYearsJson: JSON.stringify(d.eligibility.allowedAcademicYears || []),
                allowedDegreesJson: JSON.stringify(d.eligibility.allowedDegrees || []),
                allowedBranchesJson: JSON.stringify(d.eligibility.allowedBranches || []),
                allowedGraduationYearsJson: JSON.stringify(d.eligibility.allowedGraduationYears || []),
                minCgpa: d.eligibility.minCgpa ?? null,
                cgpaScale: d.eligibility.minCgpa ? d.eligibility.cgpaScale || '10.0' : null,
                additionalNotes: normalizeOptionalText(d.eligibility.additionalNotes),
              },
            }
          : undefined,
      },
    });

    const seenSkills = new Set();
    for (const sName of d.requiredSkillNames || []) {
      const clean = sName.trim();
      if (!clean || seenSkills.has(clean.toLowerCase())) continue;
      seenSkills.add(clean.toLowerCase());
      const skill = await prisma.skill.upsert({
        where: { name: clean },
        update: {},
        create: { name: clean, category: 'Technical' },
      });
      await prisma.opportunitySkill.create({
        data: { opportunityId: created.id, skillId: skill.id, requirementLevel: 'REQUIRED' },
      });
    }
    for (const sName of d.preferredSkillNames || []) {
      const clean = sName.trim();
      if (!clean || seenSkills.has(clean.toLowerCase())) continue;
      seenSkills.add(clean.toLowerCase());
      const skill = await prisma.skill.upsert({
        where: { name: clean },
        update: {},
        create: { name: clean, category: 'Technical' },
      });
      await prisma.opportunitySkill.create({
        data: { opportunityId: created.id, skillId: skill.id, requirementLevel: 'PREFERRED' },
      });
    }

    if (created.status === 'PUBLISHED') {
      const users = await prisma.user.findMany({ select: { id: true } });
      if (users.length > 0) {
        const placeLabel = created.location || created.country;
        await prisma.notification.createMany({
          data: users.map((u) => ({
            userId: u.id,
            type: 'NEW_OPPORTUNITY',
            title: 'New Opportunity Added',
            message: `${created.title}${placeLabel ? ` (${placeLabel})` : ''} is now open for discovery.`,
            linkUrl: `/opportunities/${created.slug}`,
          })),
        });
      }
    }

    const full = await prisma.opportunity.findUnique({
      where: { id: created.id },
      include: adminOppInclude,
    });

    return res.status(201).json({ opportunity: serializeOpportunity(full) });
  } catch (err) {
    console.error('Create opportunity error:', err);
    return res.status(500).json({ error: 'Failed to create opportunity.' });
  }
}

export async function updateOpportunity(req, res) {
  try {
    const schema = z.object({
      title: z.string().trim().min(3).max(160).optional(),
      status: z.enum(['PUBLISHED', 'DRAFT', 'ARCHIVED']).optional(),
      location: z.string().trim().max(120).nullable().optional(),
      country: z.string().trim().min(2).max(80).optional(),
      workMode: z.enum(['ONSITE', 'HYBRID', 'REMOTE']).optional(),
      compensationText: z.string().trim().max(200).nullable().optional(),
      durationText: z.string().trim().max(150).nullable().optional(),
      applicationDeadline: z.string().nullable().optional(),
      officialSourceUrl: httpUrlSchema.optional(),
      description: z.string().trim().max(4000).nullable().optional(),
      eligibility: z
        .object({
          allowedAcademicYears: z.array(z.string()).optional(),
          allowedDegrees: z.array(z.string()).optional(),
          allowedBranches: z.array(z.string()).optional(),
          allowedGraduationYears: z.array(z.number().int()).optional(),
          minCgpa: z.number().nullable().optional(),
          cgpaScale: z.string().nullable().optional(),
          additionalNotes: z.string().nullable().optional(),
        })
        .optional(),
      requiredSkillNames: z.array(z.string()).optional(),
      correctedFields: z.array(z.string()).optional(),
      adminNotes: z.string().max(1500).optional(),
      researchStatus: z.enum(['CACHED', 'PUBLISHED', 'NEEDS_CORRECTION', 'PENDING']).optional(),
      markResearchPublished: z.boolean().optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
    }

    const existing = await prisma.opportunity.findUnique({
      where: { id: req.params.id },
      include: adminOppInclude,
    });
    if (!existing) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const data = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.status !== undefined) data.status = parsed.data.status;
    if (parsed.data.location !== undefined) data.location = normalizeOptionalText(parsed.data.location);
    if (parsed.data.country !== undefined) {
      data.country = parsed.data.country;
      data.isIndia = parsed.data.country.toLowerCase() === 'india';
      data.isInternational = parsed.data.country.toLowerCase() !== 'india';
    }
    if (parsed.data.workMode !== undefined) data.workMode = parsed.data.workMode;
    if (parsed.data.compensationText !== undefined) {
      data.compensationText = normalizeOptionalText(parsed.data.compensationText);
    }
    if (parsed.data.durationText !== undefined) {
      data.durationText = normalizeOptionalText(parsed.data.durationText);
    }
    if (parsed.data.officialSourceUrl !== undefined) data.officialSourceUrl = parsed.data.officialSourceUrl;
    if (parsed.data.description !== undefined) {
      data.description = normalizeOptionalText(parsed.data.description);
    }
    if (parsed.data.applicationDeadline !== undefined) {
      const deadlineParsed = parseOptionalDate(parsed.data.applicationDeadline);
      if (!deadlineParsed.valid) {
        return res.status(400).json({ error: 'Invalid application deadline date.' });
      }
      data.applicationDeadline = deadlineParsed.date;
    }

    await prisma.opportunity.update({
      where: { id: req.params.id },
      data,
    });

    if (parsed.data.applicationDeadline !== undefined) {
      await syncRemindersWhenDeadlineChanges(existing.id, data.applicationDeadline);
    }

    if (parsed.data.eligibility) {
      const el = parsed.data.eligibility;
      const existingElig = existing.eligibility;
      const nextAcademicYears =
        el.allowedAcademicYears ?? safeJsonParse(existingElig?.allowedAcademicYearsJson, []);
      const nextDegrees = el.allowedDegrees ?? safeJsonParse(existingElig?.allowedDegreesJson, []);
      const nextBranches = el.allowedBranches ?? safeJsonParse(existingElig?.allowedBranchesJson, []);
      const nextGradYears =
        el.allowedGraduationYears ?? safeJsonParse(existingElig?.allowedGraduationYearsJson, []);
      const nextMinCgpa = el.minCgpa !== undefined ? el.minCgpa : existingElig?.minCgpa ?? null;
      const nextCgpaScale =
        nextMinCgpa !== null ? el.cgpaScale ?? existingElig?.cgpaScale ?? '10.0' : null;
      const nextNotes =
        el.additionalNotes !== undefined ? el.additionalNotes : existingElig?.additionalNotes ?? null;

      await prisma.opportunityEligibility.upsert({
        where: { opportunityId: existing.id },
        update: {
          allowedAcademicYearsJson: JSON.stringify(nextAcademicYears),
          allowedDegreesJson: JSON.stringify(nextDegrees),
          allowedBranchesJson: JSON.stringify(nextBranches),
          allowedGraduationYearsJson: JSON.stringify(nextGradYears),
          minCgpa: nextMinCgpa,
          cgpaScale: nextCgpaScale,
          additionalNotes: nextNotes,
        },
        create: {
          opportunityId: existing.id,
          allowedAcademicYearsJson: JSON.stringify(nextAcademicYears),
          allowedDegreesJson: JSON.stringify(nextDegrees),
          allowedBranchesJson: JSON.stringify(nextBranches),
          allowedGraduationYearsJson: JSON.stringify(nextGradYears),
          minCgpa: nextMinCgpa,
          cgpaScale: nextCgpaScale,
          additionalNotes: nextNotes,
        },
      });
    }

    if (parsed.data.requiredSkillNames) {
      await prisma.opportunitySkill.deleteMany({
        where: { opportunityId: existing.id, requirementLevel: 'REQUIRED' },
      });
      const seen = new Set();
      for (const sName of parsed.data.requiredSkillNames) {
        const clean = sName.trim();
        if (!clean || seen.has(clean.toLowerCase())) continue;
        seen.add(clean.toLowerCase());
        const skill = await prisma.skill.upsert({
          where: { name: clean },
          update: {},
          create: { name: clean, category: 'Technical' },
        });
        await prisma.opportunitySkill.create({
          data: { opportunityId: existing.id, skillId: skill.id, requirementLevel: 'REQUIRED' },
        });
      }
    }

    // Fetch refreshed opportunity & lock admin corrections on the latest ResearchRecord so subsequent AI runs preserve them
    const refreshed = await prisma.opportunity.findUnique({
      where: { id: existing.id },
      include: adminOppInclude,
    });

    const latestRec = refreshed.researchRecords?.[0];
    if (
      latestRec &&
      (parsed.data.correctedFields?.length ||
        parsed.data.eligibility ||
        parsed.data.adminNotes !== undefined ||
        parsed.data.researchStatus !== undefined ||
        parsed.data.markResearchPublished)
    ) {
      const payload = safeJsonParse(latestRec.extractedPayloadJson, {});
      const prevCorrected = Array.isArray(payload._adminCorrections?.correctedFields)
        ? payload._adminCorrections.correctedFields
        : [];
      const newFields = parsed.data.correctedFields || [];
      const combinedCorrected = Array.from(new Set([...prevCorrected, ...newFields]));

      const rawAi = payload._rawAiFindings || payload;
      const refreshedInconsistencies = detectOpportunityInconsistencies(refreshed, rawAi);

      const updatedPayload = {
        ...payload,
        _inconsistencies: refreshedInconsistencies,
        _adminCorrections: {
          lockedByAdmin: true,
          correctedFields: combinedCorrected,
          correctedAt: new Date().toISOString(),
          correctedByUserId: req.user.id,
        },
      };

      const resolvedRecStatus = parsed.data.markResearchPublished
        ? 'PUBLISHED'
        : parsed.data.researchStatus ?? latestRec.status;

      await prisma.researchRecord.update({
        where: { id: latestRec.id },
        data: {
          extractedPayloadJson: JSON.stringify(updatedPayload),
          reviewedByUserId: req.user.id,
          adminNotes:
            parsed.data.adminNotes !== undefined ? parsed.data.adminNotes : latestRec.adminNotes,
          status: resolvedRecStatus,
          publishedAt: resolvedRecStatus === 'PUBLISHED' ? new Date() : latestRec.publishedAt,
        },
      });
    }

    if (existing.status !== 'PUBLISHED' && refreshed.status === 'PUBLISHED') {
      const users = await prisma.user.findMany({ select: { id: true } });
      if (users.length > 0) {
        const placeLabel = refreshed.location || refreshed.country;
        await prisma.notification.createMany({
          data: users.map((u) => ({
            userId: u.id,
            type: 'NEW_OPPORTUNITY',
            title: 'New Opportunity Added',
            message: `${refreshed.title}${placeLabel ? ` (${placeLabel})` : ''} is now open for discovery.`,
            linkUrl: `/opportunities/${refreshed.slug}`,
          })),
        });
      }
    }

    const finalOpp = await prisma.opportunity.findUnique({
      where: { id: existing.id },
      include: adminOppInclude,
    });

    return res.json({ opportunity: serializeOpportunity(finalOpp) });
  } catch (err) {
    console.error('Update opportunity error:', err);
    return res.status(500).json({ error: 'Failed to update opportunity.' });
  }
}

export async function createResearchSource(req, res) {
  try {
    const schema = z.object({
      companyId: z.string().min(1),
      opportunityId: z.string().nullable().optional(),
      title: z.string().trim().min(3).max(200),
      sourceUrl: httpUrlSchema,
      sourceType: z.enum(['OFFICIAL_CAREERS', 'PUBLIC_REPORT', 'UNIVERSITY_PLACEMENT', 'ENGINEERING_BLOG']),
      reportingPeriod: z.string().max(80).optional(),
      excerpt: z.string().max(1000).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid source payload.' });
    }

    const source = await prisma.researchSource.create({
      data: {
        ...parsed.data,
        opportunityId: parsed.data.opportunityId || null,
        isSampleData: false,
      },
    });

    return res.status(201).json({ source });
  } catch (err) {
    console.error('Create research source error:', err);
    return res.status(500).json({ error: 'Failed to add research source.' });
  }
}

export async function triggerResearchRun(req, res) {
  try {
    const schema = z.object({
      companyId: z.string().min(1).optional(),
      opportunityId: z.string().min(1, 'Research auditing is only available for opportunities. Select an opportunity first.'),
      forceRefresh: z.boolean().optional().default(false),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Valid opportunityId is required for research auditing.',
      });
    }

    const opp = await prisma.opportunity.findUnique({
      where: { id: parsed.data.opportunityId },
      select: { id: true, companyId: true },
    });
    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }
    if (parsed.data.companyId && parsed.data.companyId !== opp.companyId) {
      return res.status(400).json({ error: 'Opportunity does not belong to the specified company.' });
    }

    const result = await runCompanyResearchWorkflow({
      companyId: opp.companyId,
      opportunityId: opp.id,
      forceRefresh: parsed.data.forceRefresh,
    });

    return res.json({
      ...result,
      record: serializeResearchRecord(result.record),
    });
  } catch (err) {
    console.error('Run research workflow error:', err);
    const status = err.statusCode || 500;
    return res.status(status).json({
      error: err.message || 'Research workflow failed.',
      code: err.code || 'RESEARCH_ERROR',
      details: err.details || null,
    });
  }
}

export async function deleteOpportunity(req, res) {
  try {
    const oppId = req.params.id;
    const outcome = await prisma.$transaction(async (tx) => {
      const opp = await tx.opportunity.findUnique({
        where: { id: oppId },
        include: { company: { select: { id: true, name: true } } },
      });

      if (!opp) {
        return { notFound: true };
      }

      // Clean up opportunity-specific dependent records & notifications cleanly so no broken links or orphans remain
      const [
        deletedSaved,
        deletedApps,
        deletedReminders,
        deletedResearchRecords,
        deletedResearchSources,
        deletedReports,
        deletedNotifications,
      ] = await Promise.all([
        tx.savedOpportunity.deleteMany({ where: { opportunityId: oppId } }),
        tx.application.deleteMany({ where: { opportunityId: oppId } }),
        tx.applicationReminder.deleteMany({ where: { opportunityId: oppId } }),
        tx.researchRecord.deleteMany({ where: { opportunityId: oppId } }),
        tx.researchSource.deleteMany({ where: { opportunityId: oppId } }),
        tx.userReport.deleteMany({ where: { opportunityId: oppId } }),
        tx.notification.deleteMany({ where: { linkUrl: `/opportunities/${opp.slug}` } }),
      ]);

      await tx.opportunityEligibility.deleteMany({ where: { opportunityId: oppId } });
      await tx.opportunitySkill.deleteMany({ where: { opportunityId: oppId } });
      await tx.aggregateSelectionAnalytics.deleteMany({ where: { opportunityId: oppId } });
      await tx.opportunity.delete({ where: { id: oppId } });

      return {
        notFound: false,
        deletedOpportunity: {
          id: opp.id,
          title: opp.title,
          companyId: opp.companyId,
          companyName: opp.company?.name || '',
        },
        cleanupCounts: {
          savedOpportunities: deletedSaved.count,
          applications: deletedApps.count,
          reminders: deletedReminders.count,
          researchRecords: deletedResearchRecords.count,
          researchSources: deletedResearchSources.count,
          userReports: deletedReports.count,
          notifications: deletedNotifications.count,
        },
      };
    });

    if (outcome.notFound) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    return res.json({
      ok: true,
      deletedOpportunity: outcome.deletedOpportunity,
      cleanupCounts: outcome.cleanupCounts,
    });
  } catch (err) {
    console.error('Delete opportunity error:', err);
    return res.status(500).json({ error: 'Failed to delete opportunity safely.' });
  }
}

export async function deleteCompany(req, res) {
  try {
    const companyId = req.params.id;
    const outcome = await prisma.$transaction(async (tx) => {
      const company = await tx.company.findUnique({
        where: { id: companyId },
        select: { id: true, name: true },
      });

      if (!company) {
        return { status: 404, error: 'Company not found.' };
      }

      const associatedCount = await tx.opportunity.count({
        where: { companyId },
      });

      if (associatedCount > 0) {
        return {
          status: 409,
          error: `Cannot delete "${company.name}" because ${associatedCount} associated opportunit${associatedCount === 1 ? 'y' : 'ies'} still exist. Delete or reassign associated opportunities first.`,
          associatedOpportunitiesCount: associatedCount,
        };
      }

      await Promise.all([
        tx.researchRecord.deleteMany({ where: { companyId } }),
        tx.researchSource.deleteMany({ where: { companyId } }),
        tx.userReport.deleteMany({ where: { companyId } }),
      ]);

      await tx.company.delete({ where: { id: companyId } });

      return {
        status: 200,
        deletedCompany: company,
      };
    });

    if (outcome.status !== 200) {
      return res.status(outcome.status).json({
        error: outcome.error,
        associatedOpportunitiesCount: outcome.associatedOpportunitiesCount,
      });
    }

    return res.json({
      ok: true,
      deletedCompany: outcome.deletedCompany,
    });
  } catch (err) {
    console.error('Delete company error:', err);
    return res.status(500).json({ error: 'Failed to delete company safely.' });
  }
}

export async function updateResearchRecord(req, res) {
  try {
    const schema = z.object({
      status: z.enum(['CACHED', 'PUBLISHED', 'NEEDS_CORRECTION', 'PENDING']).optional(),
      adminNotes: z.string().max(1500).optional(),
      correctedFields: z.array(z.string()).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid research record update.' });
    }

    const existing = await prisma.researchRecord.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return res.status(404).json({ error: 'Research record not found.' });
    }

    const updateData = {
      reviewedByUserId: req.user.id,
    };
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
    if (parsed.data.adminNotes !== undefined) updateData.adminNotes = parsed.data.adminNotes;
    if (parsed.data.status === 'PUBLISHED') {
      updateData.publishedAt = new Date();
    }

    if (parsed.data.correctedFields) {
      const payload = safeJsonParse(existing.extractedPayloadJson, {});
      payload._adminCorrections = {
        lockedByAdmin: true,
        correctedFields: Array.from(
          new Set([
            ...(payload._adminCorrections?.correctedFields || []),
            ...parsed.data.correctedFields,
          ])
        ),
        correctedAt: new Date().toISOString(),
        correctedByUserId: req.user.id,
      };
      updateData.extractedPayloadJson = JSON.stringify(payload);
    }

    const record = await prisma.researchRecord.update({
      where: { id: req.params.id },
      data: updateData,
    });

    return res.json({ record: serializeResearchRecord(record) });
  } catch (err) {
    console.error('Update research record error:', err);
    return res.status(500).json({ error: 'Failed to update research record.' });
  }
}

export async function detectDuplicates(_req, res) {
  try {
    const opportunities = await prisma.opportunity.findMany({
      include: { company: { select: { id: true, name: true } } },
    });

    const pairs = [];
    for (let i = 0; i < opportunities.length; i++) {
      for (let j = i + 1; j < opportunities.length; j++) {
        const a = opportunities[i];
        const b = opportunities[j];
        const sameUrl =
          a.officialSourceUrl &&
          b.officialSourceUrl &&
          a.officialSourceUrl.toLowerCase() === b.officialSourceUrl.toLowerCase();
        const sameCompanySimilarTitle =
          a.companyId === b.companyId &&
          a.opportunityType === b.opportunityType &&
          a.title.toLowerCase().slice(0, 24) === b.title.toLowerCase().slice(0, 24);

        if (sameUrl || sameCompanySimilarTitle) {
          pairs.push({
            reason: sameUrl ? 'Identical official source URL' : 'Same company, type, and similar title prefix',
            first: { id: a.id, title: a.title, company: a.company.name, status: a.status },
            second: { id: b.id, title: b.title, company: b.company.name, status: b.status },
          });
        }
      }
    }

    return res.json({ duplicates: pairs });
  } catch (err) {
    console.error('Detect duplicates error:', err);
    return res.status(500).json({ error: 'Failed to run duplicate detection.' });
  }
}

export async function resolveUserReport(req, res) {
  try {
    const schema = z.object({
      status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED', 'DISMISSED']),
      adminResolutionNote: z.string().max(1000).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: 'Invalid report resolution update.' });
    }

    const report = await prisma.userReport.update({
      where: { id: req.params.id },
      data: parsed.data,
    });

    return res.json({ report });
  } catch (err) {
    console.error('Resolve report error:', err);
    return res.status(500).json({ error: 'Failed to update report status.' });
  }
}
