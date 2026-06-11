import { WebSocketServer } from 'ws';
import { URL } from 'url';
import { queryOne } from '../db/index.js';
import { verifyToken } from '../middleware/auth.js';
import { statsStream, computeStats } from '../services/docker.js';

export function attachStatsWs(server) {
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const { pathname, searchParams } = new URL(req.url, 'http://x');
    const m = pathname.match(/^\/ws\/stats\/([^/]+)$/);
    if (!m) { socket.destroy(); return; }

    const siteId = m[1];
    let user;
    try { user = verifyToken(searchParams.get('token')); } catch { socket.destroy(); return; }

    queryOne('SELECT * FROM sites WHERE id = $1 AND user_id = $2', [siteId, user.sub])
      .then((site) => {
        if (!site || !site.container_id) { socket.destroy(); return; }
        wss.handleUpgrade(req, socket, head, (ws) => streamStats(ws, site.container_id));
      })
      .catch(() => socket.destroy());
  });
}

function streamStats(ws, containerId) {
  let prev = null;
  let dockerStream = null;

  statsStream(containerId)
    .then((stream) => {
      dockerStream = stream;
      stream.on('data', (chunk) => {
        try {
          const lines = chunk.toString('utf8').split('\n').filter(Boolean);
          for (const line of lines) {
            const sample = JSON.parse(line);
            const stats = computeStats(prev, sample);
            prev = sample;
            if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(stats));
          }
        } catch {}
      });
      stream.on('error', () => ws.close());
      stream.on('end', () => ws.close());
    })
    .catch(() => ws.close());

  ws.on('close', () => { if (dockerStream) dockerStream.destroy(); });
}
