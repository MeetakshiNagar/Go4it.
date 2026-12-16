import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import { serializeOpportunity } from '../services/serializers.js';

const APP_STATUSES = [
  'PLANNED',
  'APPLIED',
  'ONLINE_ASSESSMENT',
  'INTERVIEWING',
  'OFFERED',
  'REJECTED',
  'WITHDRAWN',
];

const oppInclude = {
  company: true,
  eligibility: true,
  skills: { include: { skill: true } },
};

export async function getSavedOpportunities(req, res) {
  try {
    const saved = await prisma.savedOpportunity.findMany({
      where: { userId: req.user.id },
      include: { opportunity: { include: oppInclude } },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({
      saved: saved.map((item) => ({
        id: item.id,
        savedAt: item.createdAt,
        opportunity: serializeOpportunity(item.opportunity),
      })),
    });
  } catch (err) {
    console.error('Get saved error:', err);
    return res.status(500).json({ error: 'Failed to fetch saved opportunities.' });
  }
}

export async function saveOpportunity(req, res) {
  try {
    const { opportunityId } = req.params;
    const opp = await prisma.opportunity.findUnique({ where: { id: opportunityId } });
    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const saved = await prisma.savedOpportunity.upsert({
      where: { userId_opportunityId: { userId: req.user.id, opportunityId } },
      update: {},
      create: { userId: req.user.id, opportunityId },
    });

    // If deadline is within 14 days, create an in-app deadline reminder if none exists recently
    if (opp.applicationDeadline) {
      const now = new Date();
      const diffDays = Math.ceil((new Date(opp.applicationDeadline) - now) / (1000 * 60 * 60 * 24));
      if (diffDays >= 0 && diffDays <= 14) {
        await prisma.notification.create({
          data: {
            userId: req.user.id,
            type: 'DEADLINE_REMINDER',
            title: `Upcoming Deadline (${diffDays}d left)`,
            message: `${opp.title} closes on ${new Date(opp.applicationDeadline).toLocaleDateString()}.`,
            linkUrl: `/opportunities/${opp.slug}`,
          },
        });
      }
    }

    return res.status(201).json({ saved });
  } catch (err) {
    console.error('Save opportunity error:', err);
    return res.status(500).json({ error: 'Failed to save opportunity.' });
  }
}

export async function unsaveOpportunity(req, res) {
  try {
    const { opportunityId } = req.params;
    await prisma.savedOpportunity.deleteMany({
      where: { userId: req.user.id, opportunityId },
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Unsave opportunity error:', err);
    return res.status(500).json({ error: 'Failed to remove saved opportunity.' });
  }
}

export async function getApplications(req, res) {
  try {
    const applications = await prisma.application.findMany({
      where: { userId: req.user.id },
      include: { opportunity: { include: oppInclude } },
      orderBy: { updatedAt: 'desc' },
    });

    return res.json({
      applications: applications.map((app) => ({
        ...app,
        opportunity: serializeOpportunity(app.opportunity),
      })),
    });
  } catch (err) {
    console.error('Get applications error:', err);
    return res.status(500).json({ error: 'Failed to load applications.' });
  }
}

export async function upsertApplication(req, res) {
  try {
    const schema = z.object({
      opportunityId: z.string().min(1),
      status: z.enum(APP_STATUSES).default('APPLIED'),
      appliedDate: z.string().nullable().optional(),
      nextStepDate: z.string().nullable().optional(),
      notes: z.string().max(2000).optional().default(''),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application data.' });
    }

    const opp = await prisma.opportunity.findUnique({ where: { id: parsed.data.opportunityId } });
    if (!opp) {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const existing = await prisma.application.findUnique({
      where: {
        userId_opportunityId: { userId: req.user.id, opportunityId: opp.id },
      },
    });

    const appliedDateVal = parsed.data.appliedDate
      ? new Date(parsed.data.appliedDate)
      : parsed.data.status !== 'PLANNED' && !existing?.appliedDate
      ? new Date()
      : existing?.appliedDate || null;

    const nextStepDateVal = parsed.data.nextStepDate ? new Date(parsed.data.nextStepDate) : null;

    const application = await prisma.application.upsert({
      where: {
        userId_opportunityId: { userId: req.user.id, opportunityId: opp.id },
      },
      update: {
        status: parsed.data.status,
        appliedDate: appliedDateVal,
        nextStepDate: nextStepDateVal,
        notes: parsed.data.notes,
      },
      create: {
        userId: req.user.id,
        opportunityId: opp.id,
        status: parsed.data.status,
        appliedDate: appliedDateVal,
        nextStepDate: nextStepDateVal,
        notes: parsed.data.notes,
      },
      include: { opportunity: { include: oppInclude } },
    });

    if (!existing || existing.status !== parsed.data.status) {
      await prisma.notification.create({
        data: {
          userId: req.user.id,
          type: 'APPLICATION_STATUS',
          title: 'Application Status Updated',
          message: `${opp.title} is now marked as ${parsed.data.status.replace(/_/g, ' ')}.`,
          linkUrl: '/applications',
        },
      });
    }

    return res.status(201).json({
      application: {
        ...application,
        opportunity: serializeOpportunity(application.opportunity),
      },
    });
  } catch (err) {
    console.error('Upsert application error:', err);
    return res.status(500).json({ error: 'Failed to save application.' });
  }
}

export async function updateApplication(req, res) {
  try {
    const schema = z.object({
      status: z.enum(APP_STATUSES).optional(),
      appliedDate: z.string().nullable().optional(),
      nextStepDate: z.string().nullable().optional(),
      notes: z.string().max(2000).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application update.' });
    }

    const existing = await prisma.application.findFirst({
      where: { id: req.params.id, userId: req.user.id },
      include: { opportunity: true },
    });
    if (!existing) {
      return res.status(404).json({ error: 'Application not found.' });
    }

    const updateData = {};
    if (parsed.data.status !== undefined) updateData.status = parsed.data.status;
    if (parsed.data.notes !== undefined) updateData.notes = parsed.data.notes;
    if (parsed.data.appliedDate !== undefined) {
      updateData.appliedDate = parsed.data.appliedDate ? new Date(parsed.data.appliedDate) : null;
    }
    if (parsed.data.nextStepDate !== undefined) {
      updateData.nextStepDate = parsed.data.nextStepDate ? new Date(parsed.data.nextStepDate) : null;
    }

    const updated = await prisma.application.update({
      where: { id: existing.id },
      data: updateData,
      include: { opportunity: { include: oppInclude } },
    });

    if (parsed.data.status && parsed.data.status !== existing.status) {
      await prisma.notification.create({
        data: {
          userId: req.user.id,
          type: 'APPLICATION_STATUS',
          title: 'Application Status Updated',
          message: `${existing.opportunity.title} moved from ${existing.status.replace(/_/g, ' ')} to ${parsed.data.status.replace(/_/g, ' ')}.`,
          linkUrl: '/applications',
        },
      });
    }

    return res.json({
      application: {
        ...updated,
        opportunity: serializeOpportunity(updated.opportunity),
      },
    });
  } catch (err) {
    console.error('Update application error:', err);
    return res.status(500).json({ error: 'Failed to update application.' });
  }
}

export async function deleteApplication(req, res) {
  try {
    const deleted = await prisma.application.deleteMany({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (deleted.count === 0) {
      return res.status(404).json({ error: 'Application not found.' });
    }
    return res.json({ ok: true });
  } catch (err) {
    console.error('Delete application error:', err);
    return res.status(500).json({ error: 'Failed to delete application.' });
  }
}

export async function getNotifications(req, res) {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    return res.json({ notifications, unreadCount });
  } catch (err) {
    console.error('Get notifications error:', err);
    return res.status(500).json({ error: 'Failed to load notifications.' });
  }
}

export async function markNotificationRead(req, res) {
  try {
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { isRead: true },
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Mark notification read error:', err);
    return res.status(500).json({ error: 'Failed to update notification.' });
  }
}

export async function markAllNotificationsRead(req, res) {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Mark all notifications read error:', err);
    return res.status(500).json({ error: 'Failed to update notifications.' });
  }
}
