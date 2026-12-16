import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  cancelRemindersForAppliedApplication,
  disableReminderForUser,
  evaluateDueRemindersForUser,
  isAppliedStatus,
  parseTimezoneOffsetMinutes,
  upsertReminderForUser,
} from '../services/reminderService.js';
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
  researchRecords: { orderBy: { updatedAt: 'desc' }, take: 2 },
};

export async function getSavedOpportunities(req, res) {
  try {
    const tzOffset = parseTimezoneOffsetMinutes(req);
    await evaluateDueRemindersForUser(req.user.id, tzOffset);

    const [saved, reminders, applications] = await Promise.all([
      prisma.savedOpportunity.findMany({
        where: { userId: req.user.id },
        include: { opportunity: { include: oppInclude } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.applicationReminder.findMany({
        where: { userId: req.user.id },
      }),
      prisma.application.findMany({
        where: { userId: req.user.id },
      }),
    ]);

    const reminderByOpp = new Map(reminders.map((r) => [r.opportunityId, r]));
    const appByOpp = new Map(applications.map((a) => [a.opportunityId, a]));

    return res.json({
      saved: saved.map((item) => ({
        id: item.id,
        savedAt: item.createdAt,
        reminder: reminderByOpp.get(item.opportunityId) || null,
        application: appByOpp.get(item.opportunityId) || null,
        opportunity: serializeOpportunity(item.opportunity, { includeAdminResearch: false }),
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
    if (!opp || opp.status !== 'PUBLISHED') {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const saved = await prisma.savedOpportunity.upsert({
      where: { userId_opportunityId: { userId: req.user.id, opportunityId } },
      update: {},
      create: { userId: req.user.id, opportunityId },
    });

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
    const tzOffset = parseTimezoneOffsetMinutes(req);
    await evaluateDueRemindersForUser(req.user.id, tzOffset);

    const [applications, reminders] = await Promise.all([
      prisma.application.findMany({
        where: { userId: req.user.id },
        include: { opportunity: { include: oppInclude } },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.applicationReminder.findMany({
        where: { userId: req.user.id },
      }),
    ]);

    const reminderByOpp = new Map(reminders.map((r) => [r.opportunityId, r]));

    return res.json({
      applications: applications.map((app) => ({
        ...app,
        reminder: reminderByOpp.get(app.opportunityId) || null,
        opportunity: serializeOpportunity(app.opportunity, { includeAdminResearch: false }),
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
      status: z.enum(APP_STATUSES).optional(),
      appliedDate: z.string().nullable().optional(),
      nextStepDate: z.string().nullable().optional(),
      notes: z.string().max(2000).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid application data.' });
    }

    const opp = await prisma.opportunity.findUnique({ where: { id: parsed.data.opportunityId } });
    if (!opp || opp.status !== 'PUBLISHED') {
      return res.status(404).json({ error: 'Opportunity not found.' });
    }

    const existing = await prisma.application.findUnique({
      where: {
        userId_opportunityId: { userId: req.user.id, opportunityId: opp.id },
      },
    });

    // Newly created tracking records default to PLANNED; existing status is never overwritten if omitted
    const targetStatus = parsed.data.status ?? existing?.status ?? 'PLANNED';

    const appliedDateVal =
      parsed.data.appliedDate !== undefined
        ? parsed.data.appliedDate
          ? new Date(parsed.data.appliedDate)
          : null
        : targetStatus !== 'PLANNED' && !existing?.appliedDate
        ? new Date()
        : existing?.appliedDate || null;

    const nextStepDateVal =
      parsed.data.nextStepDate !== undefined
        ? parsed.data.nextStepDate
          ? new Date(parsed.data.nextStepDate)
          : null
        : existing?.nextStepDate || null;

    const notesVal = parsed.data.notes !== undefined ? parsed.data.notes : existing?.notes || '';

    const application = await prisma.application.upsert({
      where: {
        userId_opportunityId: { userId: req.user.id, opportunityId: opp.id },
      },
      update: {
        status: targetStatus,
        appliedDate: appliedDateVal,
        nextStepDate: nextStepDateVal,
        notes: notesVal,
      },
      create: {
        userId: req.user.id,
        opportunityId: opp.id,
        status: targetStatus,
        appliedDate: appliedDateVal,
        nextStepDate: nextStepDateVal,
        notes: notesVal,
      },
      include: { opportunity: { include: oppInclude } },
    });

    if (isAppliedStatus(targetStatus)) {
      await cancelRemindersForAppliedApplication({
        userId: req.user.id,
        opportunityId: opp.id,
      });
    }

    if (!existing || existing.status !== targetStatus) {
      await prisma.notification.create({
        data: {
          userId: req.user.id,
          type: 'APPLICATION_STATUS',
          title: 'Application Status Updated',
          message: `${opp.title} is now marked as ${targetStatus.replace(/_/g, ' ')}.`,
          linkUrl: '/applications',
        },
      });
    }

    const reminder = await prisma.applicationReminder.findUnique({
      where: { userId_opportunityId: { userId: req.user.id, opportunityId: opp.id } },
    });

    return res.status(201).json({
      application: {
        ...application,
        reminder: reminder || null,
        opportunity: serializeOpportunity(application.opportunity, { includeAdminResearch: false }),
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
    } else if (
      parsed.data.status &&
      parsed.data.status !== 'PLANNED' &&
      !existing.appliedDate
    ) {
      updateData.appliedDate = new Date();
    }
    if (parsed.data.nextStepDate !== undefined) {
      updateData.nextStepDate = parsed.data.nextStepDate ? new Date(parsed.data.nextStepDate) : null;
    }

    const updated = await prisma.application.update({
      where: { id: existing.id },
      data: updateData,
      include: { opportunity: { include: oppInclude } },
    });

    if (isAppliedStatus(updated.status)) {
      await cancelRemindersForAppliedApplication({
        userId: req.user.id,
        opportunityId: existing.opportunityId,
      });
    }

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

    const reminder = await prisma.applicationReminder.findUnique({
      where: { userId_opportunityId: { userId: req.user.id, opportunityId: existing.opportunityId } },
    });

    return res.json({
      application: {
        ...updated,
        reminder: reminder || null,
        opportunity: serializeOpportunity(updated.opportunity, { includeAdminResearch: false }),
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

export async function getReminders(req, res) {
  try {
    const tzOffset = parseTimezoneOffsetMinutes(req);
    await evaluateDueRemindersForUser(req.user.id, tzOffset);
    const reminders = await prisma.applicationReminder.findMany({
      where: { userId: req.user.id },
      include: {
        opportunity: {
          select: {
            id: true,
            title: true,
            slug: true,
            applicationDeadline: true,
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return res.json({ reminders });
  } catch (err) {
    console.error('Get reminders error:', err);
    return res.status(500).json({ error: 'Failed to load reminders.' });
  }
}

export async function upsertReminder(req, res) {
  try {
    const schema = z.object({
      leadDays: z.number().int().min(0).max(30),
      isActive: z.boolean().optional().default(true),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Lead days must be an integer between 0 and 30.',
      });
    }

    const tzOffset = parseTimezoneOffsetMinutes(req);
    const reminder = await upsertReminderForUser({
      userId: req.user.id,
      opportunityId: req.params.opportunityId,
      leadDays: parsed.data.leadDays,
      isActive: parsed.data.isActive,
      tzOffsetMinutes: tzOffset,
    });

    return res.json({ reminder });
  } catch (err) {
    console.error('Upsert reminder error:', err);
    return res.status(err.statusCode || 500).json({ error: err.message || 'Failed to save reminder.' });
  }
}

export async function deleteReminder(req, res) {
  try {
    const reminder = await disableReminderForUser({
      userId: req.user.id,
      opportunityId: req.params.opportunityId,
    });
    return res.json({ ok: true, reminder });
  } catch (err) {
    console.error('Delete reminder error:', err);
    return res.status(500).json({ error: 'Failed to cancel reminder.' });
  }
}

export async function getNotifications(req, res) {
  try {
    const tzOffset = parseTimezoneOffsetMinutes(req);
    await evaluateDueRemindersForUser(req.user.id, tzOffset);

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
