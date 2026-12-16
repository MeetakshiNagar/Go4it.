import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { evaluateOpportunityAlignment } from '../services/matchingService.js';
import {
  evaluateDueRemindersForUser,
  parseTimezoneOffsetMinutes,
} from '../services/reminderService.js';
import { serializeOpportunity, serializeUserProfile } from '../services/serializers.js';

const opportunityInclude = {
  company: true,
  eligibility: true,
  skills: { include: { skill: true } },
  researchSources: true,
  researchRecords: { orderBy: { updatedAt: 'desc' }, take: 3 },
  analytics: true,
};

export async function listOpportunities(req, res) {
  try {
    const {
      q = '',
      type = '',
      workMode = '',
      region = '',
      academicYear = '',
      degree = '',
      graduationYear = '',
      skill = '',
      sort = 'newest',
    } = req.query;

    const where = { status: 'PUBLISHED' };
    if (type && ['INTERNSHIP', 'FULL_TIME'].includes(String(type))) {
      where.opportunityType = String(type);
    }
    if (workMode && ['ONSITE', 'HYBRID', 'REMOTE'].includes(String(workMode))) {
      where.workMode = String(workMode);
    }
    if (region === 'INDIA') {
      where.isIndia = true;
    } else if (region === 'INTERNATIONAL') {
      where.isInternational = true;
    }

    const rawList = await prisma.opportunity.findMany({
      where,
      include: opportunityInclude,
      orderBy: { postedAt: 'desc' },
    });

    let items = rawList.map((opp) => serializeOpportunity(opp, { includeAdminResearch: false }));

    const search = String(q).trim().toLowerCase();
    if (search) {
      items = items.filter((item) => {
        const haystack = [
          item.title,
          item.roleCategory,
          item.location,
          item.country,
          item.description,
          item.company?.name,
          ...item.requiredSkills.map((s) => s.name),
          ...item.preferredSkills.map((s) => s.name),
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(search);
      });
    }

    if (academicYear) {
      const ay = String(academicYear).toLowerCase();
      items = items.filter((item) =>
        (item.eligibility?.allowedAcademicYears || []).some((y) => y.toLowerCase().includes(ay))
      );
    }

    if (degree) {
      const deg = String(degree).toLowerCase();
      items = items.filter((item) =>
        (item.eligibility?.allowedDegrees || []).some((d) => d.toLowerCase().includes(deg))
      );
    }

    if (graduationYear) {
      const gy = Number(graduationYear);
      if (!Number.isNaN(gy)) {
        items = items.filter((item) =>
          (item.eligibility?.allowedGraduationYears || []).includes(gy)
        );
      }
    }

    if (skill) {
      const sk = String(skill).toLowerCase();
      items = items.filter((item) =>
        [...item.requiredSkills, ...item.preferredSkills].some(
          (s) => s.name.toLowerCase() === sk || s.name.toLowerCase().includes(sk)
        )
      );
    }

    let userProfile = null;
    let savedIds = new Set();
    let appMap = new Map();

    if (req.user) {
      const [profileRec, savedRecs, appRecs] = await Promise.all([
        prisma.userProfile.findUnique({
          where: { userId: req.user.id },
          include: { skills: { include: { skill: true } } },
        }),
        prisma.savedOpportunity.findMany({ where: { userId: req.user.id } }),
        prisma.application.findMany({ where: { userId: req.user.id } }),
      ]);
      userProfile = serializeUserProfile(profileRec);
      savedIds = new Set(savedRecs.map((s) => s.opportunityId));
      appMap = new Map(appRecs.map((a) => [a.opportunityId, a]));
    }

    items = items.map((item) => {
      const alignment = userProfile ? evaluateOpportunityAlignment(userProfile, item) : null;
      return {
        ...item,
        isSaved: savedIds.has(item.id),
        userApplication: appMap.get(item.id) || null,
        alignmentResult: alignment?.result || null,
      };
    });

    if (sort === 'deadline') {
      items.sort((a, b) => {
        if (!a.applicationDeadline && !b.applicationDeadline) return 0;
        if (!a.applicationDeadline) return 1;
        if (!b.applicationDeadline) return -1;
        return new Date(a.applicationDeadline) - new Date(b.applicationDeadline);
      });
    } else if (sort === 'relevance' && userProfile) {
      items.sort((a, b) => {
        const aStrong = a.alignmentResult === 'Strong Match' ? 0 : 1;
        const bStrong = b.alignmentResult === 'Strong Match' ? 0 : 1;
        if (aStrong !== bStrong) return aStrong - bStrong;
        return new Date(b.postedAt) - new Date(a.postedAt);
      });
    } else {
      items.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
    }

    const allSkills = await prisma.skill.findMany({ orderBy: { name: 'asc' } });

    return res.json({
      opportunities: items,
      availableSkills: allSkills,
      totalCount: items.length,
    });
  } catch (err) {
    console.error('List opportunities error:', err);
    return res.status(500).json({ error: 'Failed to load opportunities.' });
  }
}

export async function getDashboardSummary(req, res) {
  try {
    const rawOpportunities = await prisma.opportunity.findMany({
      where: { status: 'PUBLISHED' },
      include: opportunityInclude,
      orderBy: { postedAt: 'desc' },
    });

    const serialized = rawOpportunities.map((opp) =>
      serializeOpportunity(opp, { includeAdminResearch: false })
    );
    const recentlyAdded = serialized.slice(0, 4);

    const upcomingDeadlines = serialized
      .filter((o) => o.applicationDeadline && new Date(o.applicationDeadline) >= new Date())
      .sort((a, b) => new Date(a.applicationDeadline) - new Date(b.applicationDeadline))
      .slice(0, 5);

    let savedOpportunities = [];
    let applications = [];
    let recommended = [];
    let profileComplete = false;

    if (req.user) {
      await evaluateDueRemindersForUser(req.user.id, parseTimezoneOffsetMinutes(req));
      const [savedRecs, appRecs, profileRec] = await Promise.all([
        prisma.savedOpportunity.findMany({
          where: { userId: req.user.id },
          orderBy: { createdAt: 'desc' },
        }),
        prisma.application.findMany({
          where: { userId: req.user.id },
          orderBy: { updatedAt: 'desc' },
        }),
        prisma.userProfile.findUnique({
          where: { userId: req.user.id },
          include: { skills: { include: { skill: true } } },
        }),
      ]);

      const oppById = new Map(serialized.map((o) => [o.id, o]));
      savedOpportunities = savedRecs
        .map((s) => oppById.get(s.opportunityId))
        .filter(Boolean);

      applications = appRecs
        .map((a) => ({
          ...a,
          opportunity: oppById.get(a.opportunityId) || null,
        }))
        .filter((a) => a.opportunity);

      const userProfile = serializeUserProfile(profileRec);
      profileComplete = Boolean(
        userProfile?.academicYear && userProfile?.degree && userProfile?.graduationYear && (userProfile?.skills?.length || 0) > 0
      );

      if (userProfile) {
        recommended = serialized
          .map((opp) => ({
            ...opp,
            alignment: evaluateOpportunityAlignment(userProfile, opp),
          }))
          .filter((o) => o.alignment.result === 'Strong Match')
          .slice(0, 4);
      }
    }

    // Aggregate factual insights strictly from stored opportunities
    const indiaCount = serialized.filter((o) => o.isIndia).length;
    const intlCount = serialized.filter((o) => o.isInternational).length;
    const analyticsBackedCount = serialized.filter((o) => (o.analytics?.length || 0) > 0).length;

    return res.json({
      stats: {
        publishedOpportunities: serialized.length,
        indiaOpportunities: indiaCount,
        internationalOpportunities: intlCount,
        analyticsBackedOpportunities: analyticsBackedCount,
        savedCount: savedOpportunities.length,
        activeApplicationsCount: applications.filter((a) => !['REJECTED', 'WITHDRAWN'].includes(a.status)).length,
      },
      profileComplete,
      recommended,
      recentlyAdded,
      savedOpportunities: savedOpportunities.slice(0, 4),
      recentApplications: applications.slice(0, 5),
      upcomingDeadlines,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ error: 'Failed to load dashboard data.' });
  }
}

export async function getOpportunityDetail(req, res) {
  try {
    const { idOrSlug } = req.params;
    const opp = await prisma.opportunity.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      },
      include: opportunityInclude,
    });

    if (!opp || (opp.status !== 'PUBLISHED' && req.user?.role !== 'ADMIN')) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const serialized = serializeOpportunity(opp, { includeAdminResearch: false });
    let isSaved = false;
    let userApplication = null;
    let userReminder = null;
    let alignment = null;

    if (req.user) {
      const [saved, app, rem, profileRec] = await Promise.all([
        prisma.savedOpportunity.findUnique({
          where: { userId_opportunityId: { userId: req.user.id, opportunityId: opp.id } },
        }),
        prisma.application.findUnique({
          where: { userId_opportunityId: { userId: req.user.id, opportunityId: opp.id } },
        }),
        prisma.applicationReminder.findUnique({
          where: { userId_opportunityId: { userId: req.user.id, opportunityId: opp.id } },
        }),
        prisma.userProfile.findUnique({
          where: { userId: req.user.id },
          include: { skills: { include: { skill: true } } },
        }),
      ]);
      isSaved = Boolean(saved);
      userApplication = app;
      userReminder = rem || null;
      if (profileRec) {
        alignment = evaluateOpportunityAlignment(
          serializeUserProfile(profileRec),
          serialized
        );
      }
    }

    return res.json({
      opportunity: {
        ...serialized,
        isSaved,
        userApplication,
        userReminder,
        alignment,
      },
    });
  } catch (err) {
    console.error('Get opportunity detail error:', err);
    return res.status(500).json({ error: 'Failed to fetch opportunity details.' });
  }
}

export async function compareOpportunities(req, res) {
  try {
    const idsParam = String(req.query.ids || '');
    const ids = idsParam
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 2);

    const allOptions = await prisma.opportunity.findMany({
      where: { status: 'PUBLISHED' },
      select: {
        id: true,
        title: true,
        slug: true,
        opportunityType: true,
        location: true,
        company: { select: { name: true } },
      },
      orderBy: { postedAt: 'desc' },
    });

    if (ids.length === 0) {
      return res.json({ compared: [], options: allOptions });
    }

    const found = await prisma.opportunity.findMany({
      where: { id: { in: ids }, status: 'PUBLISHED' },
      include: opportunityInclude,
    });

    // Preserve requested order
    const byId = new Map(
      found.map((f) => [f.id, serializeOpportunity(f, { includeAdminResearch: false })])
    );
    const compared = ids.map((id) => byId.get(id)).filter(Boolean);

    return res.json({ compared, options: allOptions });
  } catch (err) {
    console.error('Compare opportunities error:', err);
    return res.status(500).json({ error: 'Failed to compare opportunities.' });
  }
}

export async function submitUserReport(req, res) {
  try {
    const schema = z.object({
      reportType: z.enum(['INACCURACY', 'BROKEN_LINK', 'DUPLICATE', 'DEADLINE_UPDATE']),
      description: z.string().trim().min(10, 'Please provide at least 10 characters explaining the issue.').max(1000),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid report payload.' });
    }

    const opp = await prisma.opportunity.findUnique({ where: { id: req.params.id } });
    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const report = await prisma.userReport.create({
      data: {
        userId: req.user?.id || null,
        companyId: opp.companyId,
        opportunityId: opp.id,
        reportType: parsed.data.reportType,
        description: parsed.data.description,
        status: 'OPEN',
      },
    });

    return res.status(201).json({ report });
  } catch (err) {
    console.error('Submit report error:', err);
    return res.status(500).json({ error: 'Failed to submit report.' });
  }
}
