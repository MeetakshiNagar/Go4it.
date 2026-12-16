import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { prisma } from '../db/prisma.js';

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');

function getJwtSecret() {
  return process.env.JWT_SECRET && process.env.JWT_SECRET.trim().length > 0
    ? process.env.JWT_SECRET.trim()
    : runtimeFallbackSecret;
}

export const AUTH_COOKIE_NAME = 'go4it_token';

export async function hashPassword(password) {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    { expiresIn: '7d' }
  );
}

export function verifyAuthToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function setAuthCookie(req, res, token) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (process.env.APP_URL && process.env.APP_URL.startsWith('https://'));

  const options = {
    httpOnly: true,
    path: '/',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
  };

  if (isHttps) {
    options.partitioned = true;
  }

  res.cookie(AUTH_COOKIE_NAME, token, options);
}

export function clearAuthCookie(req, res) {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    (process.env.APP_URL && process.env.APP_URL.startsWith('https://'));

  const options = {
    httpOnly: true,
    path: '/',
    secure: Boolean(isHttps),
    sameSite: isHttps ? 'none' : 'lax',
  };

  if (isHttps) {
    options.partitioned = true;
  }

  res.clearCookie(AUTH_COOKIE_NAME, options);
}

export async function hasAnyAdminUser() {
  const count = await prisma.user.count({ where: { role: 'ADMIN' } });
  return count > 0;
}
