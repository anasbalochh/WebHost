import { Router } from 'express';
import { v4 as uuid } from 'uuid';
import crypto from 'crypto';
import { queryAll, queryOne, execute } from '../db/index.js';
import {
  createSiteContainer,
  stopAndRemove,
  restartContainer,
  getStatus,
  getLogs,
  docker,
} from '../services/docker.js';
import { writeVhost, removeVhost, reloadNginx } from '../services/nginx.js';
import { TEMPLATES } from '../services/templates.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/;
const GIT_URL_RE = /^https?:\/\/[\w.-]+\/[\w./~-]+?(?:\.git)?$/i;

router.use(requireAuth);

router.get('/templates', (_req, res) => {
  res.json(
    Object.entries(TEMPLATES).map(([key, t]) => ({
      key, label: t.label, description: t.description, image: t.image,
    })),
  );
});

router.get('/', async (req, res, next) => {
  try {
    const rows = await queryAll(`
      SELECT id, name, subdomain, template, git_url, status, container_id, cpu_limit, mem_limit_mb, created_at
      FROM sites WHERE user_id = $1 ORDER BY created_at DESC
    `, [req.user.id]);
    res.json(rows);
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    let { name, subdomain, template, git_url, cpu_limit, mem_limit_mb } = req.body || {};

    // A pasted Git URL implies the Vercel-style git template.
    if (git_url) {
      git_url = String(git_url).trim();
      if (!GIT_URL_RE.test(git_url)) return res.status(400).json({ error: 'enter a valid public http(s) Git URL' });
      template = 'git';
    }

    if (!name || !subdomain || !template) return res.status(400).json({ error: 'name, subdomain and either a template or git_url are required' });
    if (!SUBDOMAIN_RE.test(subdomain)) return res.status(400).json({ error: 'subdomain must be lowercase alphanumeric/hyphen' });
    if (!TEMPLATES[template]) return res.status(400).json({ error: 'unknown template' });

    const dupe = await queryOne('SELECT id FROM sites WHERE subdomain = $1', [subdomain]);
    if (dupe) return res.status(409).json({ error: 'subdomain already taken' });

    const id = uuid();
    const site = {
      id,
      user_id: req.user.id,
      name,
      subdomain,
      template,
      git_url: git_url || null,
      container_id: null,
      container_name: `minihost-site-${subdomain}`,
      status: 'creating',
      webhook_token: crypto.randomBytes(20).toString('hex'),
      cpu_limit: Math.max(0.1, Math.min(2, Number(cpu_limit) || 0.5)),
      mem_limit_mb: Math.max(64, Math.min(2048, Number(mem_limit_mb) || 256)),
    };

    const inserted = await queryOne(`
      INSERT INTO sites
        (id, user_id, name, subdomain, template, git_url, container_id, container_name, status, webhook_token, cpu_limit, mem_limit_mb)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *
    `, [
      site.id, site.user_id, site.name, site.subdomain, site.template, site.git_url,
      site.container_id, site.container_name, site.status, site.webhook_token,
      site.cpu_limit, site.mem_limit_mb,
    ]);

    const containerId = await createSiteContainer(site);
    writeVhost(site);
    await reloadNginx();

    await execute('UPDATE sites SET container_id = $1, status = $2 WHERE id = $3', [containerId, 'running', id]);

    res.status(201).json({ ...inserted, container_id: containerId, status: 'running' });
  } catch (e) { next(e); }
});

async function findSite(req, res) {
  const row = await queryOne('SELECT * FROM sites WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
  if (!row) { res.status(404).json({ error: 'not found' }); return null; }
  return row;
}

router.get('/:id', async (req, res, next) => {
  try {
    const site = await findSite(req, res);
    if (!site) return;
    if (site.container_id) site.live_status = await getStatus(site.container_id);
    res.json(site);
  } catch (e) { next(e); }
});

router.post('/:id/stop', async (req, res, next) => {
  try {
    const site = await findSite(req, res); if (!site) return;
    if (site.container_id) await docker.getContainer(site.container_id).stop({ t: 5 }).catch(() => {});
    await execute('UPDATE sites SET status = $1 WHERE id = $2', ['stopped', site.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/:id/start', async (req, res, next) => {
  try {
    const site = await findSite(req, res); if (!site) return;
    if (site.container_id) await docker.getContainer(site.container_id).start().catch(() => {});
    await execute('UPDATE sites SET status = $1 WHERE id = $2', ['running', site.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

router.post('/:id/restart', async (req, res, next) => {
  try {
    const site = await findSite(req, res); if (!site) return;
    if (site.container_id) await restartContainer(site.container_id);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Vercel-style redeploy: rebuild the container from scratch so Git repos
// re-clone the latest commit. Keeps the same subdomain and Nginx routing.
router.post('/:id/redeploy', async (req, res, next) => {
  try {
    const site = await findSite(req, res); if (!site) return;
    await execute('UPDATE sites SET status = $1 WHERE id = $2', ['creating', site.id]);
    await stopAndRemove(site.container_id);
    const containerId = await createSiteContainer(site);
    writeVhost(site);
    await reloadNginx();
    await execute('UPDATE sites SET container_id = $1, status = $2 WHERE id = $3', [containerId, 'running', site.id]);
    res.json({ ok: true, container_id: containerId });
  } catch (e) { next(e); }
});

router.get('/:id/logs', async (req, res, next) => {
  try {
    const site = await findSite(req, res); if (!site) return;
    const logs = site.container_id ? await getLogs(site.container_id, 300) : '';
    res.type('text/plain').send(logs);
  } catch (e) { next(e); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const site = await findSite(req, res); if (!site) return;
    await stopAndRemove(site.container_id);
    removeVhost(site.subdomain);
    await reloadNginx();
    await execute('DELETE FROM sites WHERE id = $1', [site.id]);
    res.json({ ok: true });
  } catch (e) { next(e); }
});

export default router;
