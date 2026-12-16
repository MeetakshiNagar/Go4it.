import { z } from 'zod';
import { prisma } from '../db/prisma.js';
import {
  clearAuthCookie,
  hasAnyAdminUser,
  hashPassword,
  setAuthCookie,
  signAuthToken,
  verifyPassword,
} from '../services/authService.js';
import {
  evaluateDueRemindersForUser,
  parseTimezoneOffsetMinutes,
} from '../services/reminderService.js';

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

const claimAdminSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  email: z.string().trim().email('Valid email is required').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  passcode: z.string().optional(),
});

export async function register(req, res) {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const user = await prisma.user.create({
      data: {
        name: parsed.data.name,
        email,
        passwordHash,
        role: 'STUDENT',
        profile: {
          create: {
            gradingScale: '10.0',
          },
        },
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    await prisma.notification.create({
      data: {
        userId: user.id,
        type: 'SYSTEM',
        title: 'Welcome to Go4it',
        message: 'Complete your academic profile in My Career Analysis to evaluate how opportunities align with your background.',
        linkUrl: '/analysis',
      },
    });

    const token = signAuthToken(user);
    setAuthCookie(req, res, token);

    return res.status(201).json({ user });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Failed to register account.' });
  }
}

export async function login(req, res) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid credentials.' });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const safeUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };

    const token = signAuthToken(safeUser);
    setAuthCookie(req, res, token);

    try {
      await evaluateDueRemindersForUser(safeUser.id, parseTimezoneOffsetMinutes(req));
    } catch (remErr) {
      console.warn('Reminder evaluation on login warning:', remErr);
    }

    return res.json({ user: safeUser });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Failed to sign in.' });
  }
}

export async function logout(req, res) {
  clearAuthCookie(req, res);
  return res.json({ ok: true });
}

export async function me(req, res) {
  return res.json({ user: req.user || null });
}

export async function adminStatus(_req, res) {
  const hasAdmin = await hasAnyAdminUser();
  const envPasscodeSet = Boolean(process.env.ADMIN_BOOTSTRAP_PASSCODE && process.env.ADMIN_BOOTSTRAP_PASSCODE.trim());
  return res.json({
    hasAdmin,
    requiresPasscode: envPasscodeSet,
    canClaimFirstAdmin: !hasAdmin || envPasscodeSet,
  });
}

export async function claimAdmin(req, res) {
  try {
    const parsed = claimAdminSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid admin setup input.' });
    }

    const envPasscode = (process.env.ADMIN_BOOTSTRAP_PASSCODE || '').trim();
    const hasAdmin = await hasAnyAdminUser();

    if (envPasscode) {
      if (parsed.data.passcode !== envPasscode) {
        return res.status(403).json({ error: 'Invalid administrator setup passcode.' });
      }
    } else if (hasAdmin) {
      return res.status(403).json({ error: 'An administrator account has already been claimed.' });
    }

    const email = parsed.data.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    const passwordHash = await hashPassword(parsed.data.password);

    let adminUser;
    if (existing) {
      const passwordMatches = await verifyPassword(parsed.data.password, existing.passwordHash);
      if (!passwordMatches && hasAdmin && !envPasscode) {
        return res.status(403).json({ error: 'Account password verification failed.' });
      }
      adminUser = await prisma.user.update({
        where: { id: existing.id },
        data: { role: 'ADMIN' },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
    } else {
      adminUser = await prisma.user.create({
        data: {
          name: parsed.data.name || 'Go4it Administrator',
          email,
          passwordHash,
          role: 'ADMIN',
          profile: { create: { gradingScale: '10.0' } },
        },
        select: { id: true, name: true, email: true, role: true, createdAt: true },
      });
    }

    const token = signAuthToken(adminUser);
    setAuthCookie(req, res, token);

    return res.status(201).json({ user: adminUser });
  } catch (err) {
    console.error('Claim admin error:', err);
    return res.status(500).json({ error: 'Failed to set up administrator account.' });
  }
}

export async function updateAccount(req, res) {
  try {
    const schema = z.object({
      name: z.string().trim().min(2).max(80),
      currentPassword: z.string().optional(),
      newPassword: z.string().min(8).max(128).optional(),
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid account update.' });
    }

    const updateData = { name: parsed.data.name };

    if (parsed.data.newPassword) {
      if (!parsed.data.currentPassword) {
        return res.status(400).json({ error: 'Current password is required to change password.' });
      }
      const dbUser = await prisma.user.findUnique({ where: { id: req.user.id } });
      const valid = await verifyPassword(parsed.data.currentPassword, dbUser.passwordHash);
      if (!valid) {
        return res.status(401).json({ error: 'Current password is incorrect.' });
      }
      updateData.passwordHash = await hashPassword(parsed.data.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: updateData,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    });

    return res.json({ user: updated });
  } catch (err) {
    console.error('Update account error:', err);
    return res.status(500).json({ error: 'Failed to update account settings.' });
  }
}
