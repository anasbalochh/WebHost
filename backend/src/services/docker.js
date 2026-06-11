import Docker from 'dockerode';
import { getTemplate } from './templates.js';

const docker = new Docker({ socketPath: '/var/run/docker.sock' });
const NETWORK = process.env.DOCKER_NETWORK || 'minihost_net';
const NPM_CACHE_VOLUME = process.env.NPM_CACHE_VOLUME || 'minihost_npm_cache';

export { docker };

async function ensureNpmCacheVolume() {
  try {
    await docker.getVolume(NPM_CACHE_VOLUME).inspect();
  } catch {
    await docker.createVolume({ Name: NPM_CACHE_VOLUME });
  }
}

export async function ensureImage(image) {
  try {
    await docker.getImage(image).inspect();
  } catch {
    console.log(`[docker] pulling ${image}...`);
    await new Promise((resolve, reject) => {
      docker.pull(image, (err, stream) => {
        if (err) return reject(err);
        docker.modem.followProgress(stream, (e) => (e ? reject(e) : resolve()));
      });
    });
  }
}

export async function createSiteContainer(site) {
  const tpl = getTemplate(site.template);
  await ensureImage(tpl.image);

  const env = Object.entries(tpl.env).map(([k, v]) => `${k}=${v}`);
  if (site.git_url) env.push(`REPO_URL=${site.git_url}`);

  const hostConfig = {
    Memory: site.mem_limit_mb * 1024 * 1024,
    NanoCpus: Math.floor(site.cpu_limit * 1e9),
    RestartPolicy: { Name: 'unless-stopped' },
    NetworkMode: NETWORK,
  };

  // Reuse downloaded npm packages across Git deploys on this host.
  if (site.template === 'git') {
    await ensureNpmCacheVolume();
    hostConfig.Binds = [`${NPM_CACHE_VOLUME}:/root/.npm`];
  }

  const container = await docker.createContainer({
    Image: tpl.image,
    name: site.container_name,
    Env: env,
    Cmd: tpl.cmd || undefined,
    Labels: {
      'minihost.site_id': site.id,
      'minihost.subdomain': site.subdomain,
      'minihost.template': site.template,
    },
    HostConfig: hostConfig,
    NetworkingConfig: {
      EndpointsConfig: {
        [NETWORK]: { Aliases: [site.container_name] },
      },
    },
  });

  await container.start();
  return container.id;
}

export async function stopAndRemove(containerId) {
  if (!containerId) return;
  try {
    const c = docker.getContainer(containerId);
    try { await c.stop({ t: 5 }); } catch {}
    await c.remove({ force: true });
  } catch (e) {
    if (!/no such container/i.test(e.message)) throw e;
  }
}

export async function restartContainer(containerId) {
  return docker.getContainer(containerId).restart({ t: 5 });
}

export async function getStatus(containerId) {
  try {
    const info = await docker.getContainer(containerId).inspect();
    return info.State.Status;
  } catch {
    return 'missing';
  }
}

export async function getLogs(containerId, tail = 200) {
  const c = docker.getContainer(containerId);
  const buf = await c.logs({ stdout: true, stderr: true, tail, timestamps: true });
  return buf.toString('utf8');
}

export function statsStream(containerId) {
  return docker.getContainer(containerId).stats({ stream: true });
}

export function computeStats(prev, sample) {
  const cpuDelta = sample.cpu_stats.cpu_usage.total_usage - (prev?.cpu_stats?.cpu_usage?.total_usage || 0);
  const sysDelta = sample.cpu_stats.system_cpu_usage - (prev?.cpu_stats?.system_cpu_usage || 0);
  const cpus = sample.cpu_stats.online_cpus || 1;
  const cpuPct = sysDelta > 0 ? (cpuDelta / sysDelta) * cpus * 100 : 0;

  const memUsed = sample.memory_stats.usage || 0;
  const memLimit = sample.memory_stats.limit || 1;
  const memPct = (memUsed / memLimit) * 100;

  const nets = sample.networks || {};
  let rx = 0, tx = 0;
  for (const n of Object.values(nets)) { rx += n.rx_bytes; tx += n.tx_bytes; }

  return {
    cpu_pct: +cpuPct.toFixed(2),
    mem_used_mb: +(memUsed / 1048576).toFixed(1),
    mem_limit_mb: +(memLimit / 1048576).toFixed(0),
    mem_pct: +memPct.toFixed(2),
    net_rx_bytes: rx,
    net_tx_bytes: tx,
    ts: Date.now(),
  };
}
