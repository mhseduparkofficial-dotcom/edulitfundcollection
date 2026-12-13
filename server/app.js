import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDb } from './db.js';
import { requireAuth } from './middleware/auth.js';
import { createAuthRouter } from './routes/auth.js';
import { createBatchesRouter } from './routes/batches.js';
import { createDashboardRouter } from './routes/dashboard.js';
import { createExpensesRouter } from './routes/expenses.js';
import { createReportsRouter } from './routes/reports.js';
import { createSettingsRouter } from './routes/settings.js';
import { createStudentsRouter } from './routes/students.js';
import { createTeamsRouter } from './routes/teams.js';
import { createTransactionsRouter } from './routes/transactions.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ dbPath } = {}) {
  const db = createDb(dbPath);
  const app = express();

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'edulit-fund-portal' });
  });

  app.use('/api/auth', createAuthRouter(db));

  const authGuard = requireAuth(db);
  app.use('/api/dashboard', authGuard, createDashboardRouter(db));
  app.use('/api/batches', authGuard, createBatchesRouter(db));
  app.use('/api/teams', authGuard, createTeamsRouter(db));
  app.use('/api/students', authGuard, createStudentsRouter(db));
  app.use('/api/transactions', authGuard, createTransactionsRouter(db));
  app.use('/api/expenses', authGuard, createExpensesRouter(db));
  app.use('/api/reports', authGuard, createReportsRouter(db));
  app.use('/api/settings', authGuard, createSettingsRouter(db));

  const clientDist = path.join(__dirname, '..', 'client', 'dist');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: err.message || 'Internal server error' });
  });

  return { app, db };
}
