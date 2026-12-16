import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { ensureDatabaseReady } from './server/db/bootstrap.js';
import { csrfProtection } from './server/middleware/auth.js';
import adminRoutes from './server/routes/adminRoutes.js';
import analyticsRoutes from './server/routes/analyticsRoutes.js';
import authRoutes from './server/routes/authRoutes.js';
import opportunityRoutes from './server/routes/opportunityRoutes.js';
import profileRoutes from './server/routes/profileRoutes.js';
import workspaceRoutes from './server/routes/workspaceRoutes.js';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'go4it-api' });
});

// Apply CSRF header/origin validation on all API mutating endpoints
app.use('/api', csrfProtection);

// REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/workspace', workspaceRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// Error handler for API routes
app.use('/api', (err, _req, res, _next) => {
  console.error('Unhandled API error:', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
});

async function startServer() {
  await ensureDatabaseReady();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Go4it server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Go4it server:', err);
  process.exit(1);
});
