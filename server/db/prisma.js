import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

export function resolveSqliteDatabaseUrl() {
  const defaultDbPath = path.resolve(process.cwd(), 'prisma', 'dev.db');
  const rawUrl = (process.env.DATABASE_URL || '').trim();

  if (rawUrl.startsWith('file:')) {
    const filePart = rawUrl.slice('file:'.length);
    if (filePart === './dev.db' || filePart === 'dev.db') {
      return `file:${defaultDbPath}`;
    }
    return rawUrl;
  }

  return `file:${defaultDbPath}`;
}

export const resolvedDatabaseUrl = resolveSqliteDatabaseUrl();
process.env.DATABASE_URL = resolvedDatabaseUrl;

const globalForPrisma = globalThis;

export const prisma =
  globalForPrisma.__go4itPrisma ||
  new PrismaClient({
    datasources: {
      db: {
        url: resolvedDatabaseUrl,
      },
    },
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__go4itPrisma = prisma;
}

export function safeJsonParse(raw, fallback = null) {
  if (raw === null || raw === undefined || raw === '') return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
