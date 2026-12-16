import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { seedDatabase } from '../../prisma/seed.js';
import { prisma, resolvedDatabaseUrl } from './prisma.js';

let initPromise = null;

export async function ensureDatabaseReady() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const dbDir = path.dirname(resolvedDatabaseUrl.replace(/^file:/, ''));
    if (dbDir && !fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }

    let hasSchema = false;
    try {
      const rows = await prisma.$queryRawUnsafe(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='Opportunity';"
      );
      hasSchema = Array.isArray(rows) && rows.length > 0;
    } catch {
      hasSchema = false;
    }

    if (!hasSchema) {
      const prismaBin = path.resolve(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js');
      console.log('Initializing SQLite database schema...');
      execFileSync(process.execPath, [prismaBin, 'db', 'push', '--skip-generate'], {
        cwd: process.cwd(),
        env: { ...process.env, DATABASE_URL: resolvedDatabaseUrl },
        stdio: 'inherit',
      });
    }

    const oppCount = await prisma.opportunity.count();
    if (oppCount === 0) {
      await seedDatabase(prisma);
    }
  })();

  return initPromise;
}
