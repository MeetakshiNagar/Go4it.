import { prisma } from '../db/prisma.js';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function parseTimezoneOffsetMinutes(reqOrOffset) {
  let raw = reqOrOffset;
  if (reqOrOffset && typeof reqOrOffset === 'object' && 'headers' in reqOrOffset) {
    raw = reqOrOffset.headers['x-timezone-offset'] ?? reqOrOffset.query?.tzOffset ?? 0;
  }
  const num = Number(raw);
  if (!Number.isFinite(num)) return 0;
  return Math.max(-840, Math.min(840, Math.trunc(num)));
}

export function getDeadlineDayStartUtc(deadline) {
  if (!deadline) return null;
  const d = new Date(deadline);
  if (Number.isNaN(d.getTime())) return null;
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

export function getLocalTodayStartUtc(referenceNow = new Date(), tzOffsetMinutes = 0) {
  const shifted = new Date(referenceNow.getTime() - tzOffsetMinutes * 60 * 1000);
  return Date.UTC(shifted.getUTCFullYear(), shifted.getUTCMonth(), shifted.getUTCDate());
}

export function computeScheduledDate(applicationDeadline, leadDays) {
  const deadlineDayUtc = getDeadlineDayStartUtc(applicationDeadline);
  if (deadlineDayUtc === null) return null;
  const safeLead = Math.max(0, Math.min(30, Math.trunc(Number(leadDays) || 0)));
  return new Date(deadlineDayUtc - safeLead * MS_PER_DAY);
}

export function isDeadlineExpired(applicationDeadline, referenceNow = new Date(), tzOffsetMinutes = 0) {
  const deadlineDayUtc = getDeadlineDayStartUtc(applicationDeadline);
  if (deadlineDayUtc === null) return true;
  const todayStartUtc = getLocalTodayStartUtc(referenceNow, tzOffsetMinutes);
  return deadlineDayUtc < todayStartUtc;
}

export function isAppliedStatus(status) {
  return String(status || '').trim().toUpperCase() === 'APPLIED';
}

export async function cancelRemindersForAppliedApplication({ userId, opportunityId }) {
  return prisma.applicationReminder.updateMany({
    where: {
      userId,
      opportunityId,
      isActive: true,
    },
    data: {
      isActive: false,
      cancelledReason: 'MARKED_APPLIED',
    },
  });
}

export async function syncRemindersWhenDeadlineChanges(opportunityId, newDeadline) {
  const activeReminders = await prisma.applicationReminder.findMany({
    where: { opportunityId, isActive: true },
  });
  if (activeReminders.length === 0) return;

  if (!newDeadline || isDeadlineExpired(newDeadline)) {
    await prisma.applicationReminder.updateMany({
      where: { opportunityId, isActive: true },
      data: {
        isActive: false,
        scheduledFor: null,
        cancelledReason: newDeadline ? 'DEADLINE_EXPIRED' : 'DEADLINE_REMOVED',
      },
    });
    return;
  }

  const normalizedDeadline = new Date(newDeadline);
  for (const rem of activeReminders) {
    const nextScheduled = computeScheduledDate(normalizedDeadline, rem.leadDays);
    const deadlineChanged =
      !rem.lastDeadlineSnapshot ||
      rem.lastDeadlineSnapshot.getTime() !== normalizedDeadline.getTime();

    await prisma.applicationReminder.update({
      where: { id: rem.id },
      data: {
        scheduledFor: nextScheduled,
        lastDeadlineSnapshot: normalizedDeadline,
        triggeredAt: deadlineChanged ? null : rem.triggeredAt,
      },
    });
  }
}

export async function upsertReminderForUser({
  userId,
  opportunityId,
  leadDays,
  isActive = true,
  tzOffsetMinutes = 0,
}) {
  const parsedLead = Number(leadDays);
  if (!Number.isInteger(parsedLead) || parsedLead < 0 || parsedLead > 30) {
    const err = new Error('Reminder lead time must be an integer between 0 and 30 days.');
    err.statusCode = 400;
    throw err;
  }

  const [opp, application, existing] = await Promise.all([
    prisma.opportunity.findUnique({ where: { id: opportunityId } }),
    prisma.application.findUnique({
      where: { userId_opportunityId: { userId, opportunityId } },
    }),
    prisma.applicationReminder.findUnique({
      where: { userId_opportunityId: { userId, opportunityId } },
    }),
  ]);

  if (!opp || opp.status !== 'PUBLISHED') {
    const err = new Error('Opportunity not found.');
    err.statusCode = 404;
    throw err;
  }

  if (isActive) {
    if (isAppliedStatus(application?.status)) {
      const err = new Error(
        'Deadline reminders cannot be enabled while this application is marked Applied. Change the status away from Applied to re-enable reminders.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (!opp.applicationDeadline) {
      const err = new Error(
        'Reminders cannot be configured for opportunities without a fixed application deadline.'
      );
      err.statusCode = 400;
      throw err;
    }

    if (isDeadlineExpired(opp.applicationDeadline, new Date(), tzOffsetMinutes)) {
      const err = new Error('Reminders cannot be enabled for expired application deadlines.');
      err.statusCode = 400;
      throw err;
    }
  }

  const scheduledFor = opp.applicationDeadline
    ? computeScheduledDate(opp.applicationDeadline, parsedLead)
    : null;

  const deadlineSnapshot = opp.applicationDeadline ? new Date(opp.applicationDeadline) : null;
  const shouldResetTrigger =
    isActive &&
    (!existing ||
      !existing.isActive ||
      existing.leadDays !== parsedLead ||
      existing.lastDeadlineSnapshot?.getTime() !== deadlineSnapshot?.getTime());

  const reminder = await prisma.applicationReminder.upsert({
    where: {
      userId_opportunityId: { userId, opportunityId },
    },
    update: {
      leadDays: parsedLead,
      isActive: Boolean(isActive),
      scheduledFor: isActive ? scheduledFor : null,
      lastDeadlineSnapshot: deadlineSnapshot,
      cancelledReason: isActive ? null : 'USER_DISABLED',
      triggeredAt: shouldResetTrigger ? null : existing?.triggeredAt || null,
    },
    create: {
      userId,
      opportunityId,
      leadDays: parsedLead,
      isActive: Boolean(isActive),
      scheduledFor: isActive ? scheduledFor : null,
      lastDeadlineSnapshot: deadlineSnapshot,
      cancelledReason: isActive ? null : 'USER_DISABLED',
      triggeredAt: null,
    },
  });

  if (isActive) {
    await evaluateDueRemindersForUser(userId, tzOffsetMinutes);
    return prisma.applicationReminder.findUnique({ where: { id: reminder.id } });
  }

  return reminder;
}

export async function disableReminderForUser({ userId, opportunityId }) {
  const existing = await prisma.applicationReminder.findUnique({
    where: { userId_opportunityId: { userId, opportunityId } },
  });
  if (!existing) return null;

  return prisma.applicationReminder.update({
    where: { id: existing.id },
    data: {
      isActive: false,
      scheduledFor: null,
      cancelledReason: 'USER_DISABLED',
    },
  });
}

export async function evaluateDueRemindersForUser(userId, tzOffsetMinutes = 0, referenceNow = new Date()) {
  if (!userId) return [];

  const activeReminders = await prisma.applicationReminder.findMany({
    where: { userId, isActive: true },
    include: { opportunity: true },
  });

  if (activeReminders.length === 0) return [];

  const oppIds = activeReminders.map((r) => r.opportunityId);
  const apps = await prisma.application.findMany({
    where: { userId, opportunityId: { in: oppIds } },
  });
  const appByOppId = new Map(apps.map((a) => [a.opportunityId, a]));

  const todayStartUtc = getLocalTodayStartUtc(referenceNow, tzOffsetMinutes);
  const createdNotifications = [];

  for (const rem of activeReminders) {
    const opp = rem.opportunity;
    const app = appByOppId.get(rem.opportunityId);

    if (isAppliedStatus(app?.status)) {
      await prisma.applicationReminder.update({
        where: { id: rem.id },
        data: { isActive: false, cancelledReason: 'MARKED_APPLIED' },
      });
      continue;
    }

    if (!opp || opp.status !== 'PUBLISHED' || !opp.applicationDeadline) {
      await prisma.applicationReminder.update({
        where: { id: rem.id },
        data: { isActive: false, scheduledFor: null, cancelledReason: 'DEADLINE_REMOVED' },
      });
      continue;
    }

    if (isDeadlineExpired(opp.applicationDeadline, referenceNow, tzOffsetMinutes)) {
      await prisma.applicationReminder.update({
        where: { id: rem.id },
        data: { isActive: false, cancelledReason: 'DEADLINE_EXPIRED' },
      });
      continue;
    }

    const scheduledFor = computeScheduledDate(opp.applicationDeadline, rem.leadDays);
    const deadlineChanged =
      !rem.lastDeadlineSnapshot ||
      rem.lastDeadlineSnapshot.getTime() !== opp.applicationDeadline.getTime();

    let triggeredAt = rem.triggeredAt;
    if (deadlineChanged) {
      await prisma.applicationReminder.update({
        where: { id: rem.id },
        data: {
          scheduledFor,
          lastDeadlineSnapshot: opp.applicationDeadline,
          triggeredAt: null,
        },
      });
      triggeredAt = null;
    }

    if (!triggeredAt && scheduledFor && scheduledFor.getTime() <= todayStartUtc) {
      // Atomic claim prevents duplicate notifications under concurrent requests
      const claim = await prisma.applicationReminder.updateMany({
        where: {
          id: rem.id,
          isActive: true,
          triggeredAt: null,
        },
        data: {
          triggeredAt: new Date(),
          scheduledFor,
          lastDeadlineSnapshot: opp.applicationDeadline,
        },
      });

      if (claim.count === 1) {
        const deadlineDayUtc = getDeadlineDayStartUtc(opp.applicationDeadline);
        const daysLeft = Math.max(0, Math.round((deadlineDayUtc - todayStartUtc) / MS_PER_DAY));
        const formattedDate = opp.applicationDeadline.toISOString().slice(0, 10);
        const title =
          daysLeft === 0
            ? `Deadline Today: ${opp.title}`
            : daysLeft === 1
            ? `Deadline Tomorrow: ${opp.title}`
            : `Deadline Reminder (${daysLeft}d left): ${opp.title}`;
        const leadNote =
          rem.leadDays === 0
            ? 'scheduled for deadline day'
            : `scheduled ${rem.leadDays} day${rem.leadDays === 1 ? '' : 's'} before deadline`;

        const notification = await prisma.notification.create({
          data: {
            userId,
            type: 'DEADLINE_REMINDER',
            title,
            message: `${opp.title} closes on ${formattedDate} (${leadNote}).`,
            linkUrl: `/opportunities/${opp.slug}`,
          },
        });
        createdNotifications.push(notification);
      }
    }
  }

  return createdNotifications;
}
