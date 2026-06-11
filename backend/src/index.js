import express from 'express';
import cors from 'cors';
import http from 'http';
import 'dotenv/config';

import { initDb } from './db/index.js';
import authRoutes from './routes/auth.js';
import sitesRoutes from './routes/sites.js';
import webhooksRoutes from './routes/webhooks.js';
import { attachStatsWs } from './ws/stats.js';

const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());
app.use(express.json());

app.get('/health', (_req, res) => res.json({ ok: true, uptime: process.uptime() }));

app.use('/auth', authRoutes);
app.use('/sites', sitesRoutes);
app.use('/webhooks', webhooksRoutes);

app.use((err, _req, res, _next) => {
  console.error('[error]', err);
  res.status(err.status || 500).json({ error: err.message || 'internal error' });
});

const server = http.createServer(app);
attachStatsWs(server);

initDb()
  .then(() => {
    server.listen(PORT, () => {
      console.log(`[minihost-api] listening on :${PORT}`);
    });
  })
  .catch((err) => {
    console.error('[minihost-api] failed to connect to database:', err.message);
    process.exit(1);
  });
