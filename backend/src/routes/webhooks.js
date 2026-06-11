import { Router } from 'express';
import { queryOne, execute } from '../db/index.js';
import { createSiteContainer, stopAndRemove, restartContainer } from '../services/docker.js';
import { writeVhost, reloadNginx } from '../services/nginx.js';

const router = Router();

// Point a GitHub/GitLab push webhook here. For Git-backed sites we recreate the
// container so the latest commit is cloned and rebuilt (true auto-deploy).
router.post('/:token', async (req, res, next) => {
  try {
    const site = await queryOne('SELECT * FROM sites WHERE webhook_token = $1', [req.params.token]);
    if (!site) return res.status(404).json({ error: 'unknown webhook' });

    if (site.git_url) {
      await execute('UPDATE sites SET status = $1 WHERE id = $2', ['creating', site.id]);
      await stopAndRemove(site.container_id);
      const containerId = await createSiteContainer(site);
      writeVhost(site);
      await reloadNginx();
      await execute('UPDATE sites SET container_id = $1, status = $2 WHERE id = $3', [containerId, 'running', site.id]);
      return res.json({ ok: true, site: site.subdomain, action: 'redeployed-from-git' });
    }

    if (site.container_id) await restartContainer(site.container_id).catch(() => {});
    res.json({ ok: true, site: site.subdomain, action: 'restarted' });
  } catch (e) { next(e); }
});

export default router;
