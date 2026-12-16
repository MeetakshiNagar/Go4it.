import { prisma } from '../db/prisma.js';
import { serializeAnalytics } from '../services/serializers.js';

export async function listSelectionAnalytics(_req, res) {
  try {
    const records = await prisma.aggregateSelectionAnalytics.findMany({
      include: {
        opportunity: {
          include: {
            company: true,
            researchSources: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    const publishedOpportunities = await prisma.opportunity.findMany({
      where: { status: 'PUBLISHED' },
      include: {
        company: true,
        skills: { include: { skill: true } },
        analytics: { select: { id: true } },
      },
      orderBy: { postedAt: 'desc' },
    });

    // Derive actual skill frequency across stored opportunities (no fabricated counts)
    const skillCounts = new Map();
    for (const opp of publishedOpportunities) {
      for (const os of opp.skills) {
        const name = os.skill?.name;
        if (!name) continue;
        skillCounts.set(name, (skillCounts.get(name) || 0) + 1);
      }
    }
    const skillDemandSummary = Array.from(skillCounts.entries())
      .map(([name, count]) => ({ label: name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return res.json({
      analyticsRecords: records.map((r) => ({
        ...serializeAnalytics(r),
        sources: r.opportunity?.researchSources || [],
      })),
      opportunitiesWithoutAnalytics: publishedOpportunities
        .filter((o) => o.analytics.length === 0)
        .map((o) => ({
          id: o.id,
          title: o.title,
          slug: o.slug,
          companyName: o.company.name,
          opportunityType: o.opportunityType,
          location: o.location,
        })),
      datasetSummary: {
        totalPublishedOpportunities: publishedOpportunities.length,
        opportunitiesWithAggregateIntelligence: records.length,
        skillDemandAcrossStoredRoles: skillDemandSummary,
      },
    });
  } catch (err) {
    console.error('List selection analytics error:', err);
    return res.status(500).json({ error: 'Failed to load selection intelligence.' });
  }
}

export async function getOpportunityAnalytics(req, res) {
  try {
    const records = await prisma.aggregateSelectionAnalytics.findMany({
      where: { opportunityId: req.params.opportunityId },
      include: {
        opportunity: {
          include: { company: true, researchSources: true },
        },
      },
    });

    return res.json({
      analytics: records.map((r) => ({
        ...serializeAnalytics(r),
        sources: r.opportunity?.researchSources || [],
      })),
    });
  } catch (err) {
    console.error('Get opportunity analytics error:', err);
    return res.status(500).json({ error: 'Failed to fetch opportunity analytics.' });
  }
}
