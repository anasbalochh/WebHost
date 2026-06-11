import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, statsWsUrl, API_URL } from '../api.js';

const MAX_POINTS = 60;

function Sparkline({ values, max, color }) {
  const w = 280, h = 60, pad = 4;
  if (values.length < 2) return <svg width={w} height={h} />;
  const step = (w - pad * 2) / (MAX_POINTS - 1);
  const points = values.map((v, i) => {
    const x = pad + i * step;
    const y = h - pad - (Math.min(v, max) / max) * (h - pad * 2);
    return `${x},${y}`;
  }).join(' ');
  return (
    <svg width={w} height={h} className="block">
      <polyline fill="none" stroke={color} strokeWidth="2" points={points} />
    </svg>
  );
}

export default function SiteDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [site, setSite] = useState(null);
  const [stats, setStats] = useState({ cpu: [], mem: [], current: null });
  const [logs, setLogs] = useState('');
  const [err, setErr] = useState('');
  const wsRef = useRef(null);

  async function load() {
    try { setSite(await api(`/sites/${id}`)); } catch (e) { setErr(e.message); }
  }

  useEffect(() => { load(); }, [id]);

  useEffect(() => {
    if (!site || site.status !== 'running') return;
    const ws = new WebSocket(statsWsUrl(site.id));
    wsRef.current = ws;
    ws.onmessage = (e) => {
      const s = JSON.parse(e.data);
      setStats(prev => ({
        current: s,
        cpu: [...prev.cpu, s.cpu_pct].slice(-MAX_POINTS),
        mem: [...prev.mem, s.mem_pct].slice(-MAX_POINTS),
      }));
    };
    return () => ws.close();
  }, [site?.id, site?.status]);

  async function action(verb) {
    setErr('');
    try { await api(`/sites/${id}/${verb}`, { method: 'POST' }); await load(); }
    catch (e) { setErr(e.message); }
  }

  async function loadLogs() {
    try {
      const res = await fetch(`${API_URL}/sites/${id}/logs`);
      setLogs(await res.text());
    } catch (e) { setErr(e.message); }
  }

  async function redeploy() {
    setErr('');
    try { await api(`/sites/${id}/redeploy`, { method: 'POST' }); await load(); }
    catch (e) { setErr(e.message); }
  }

  async function destroy() {
    if (!confirm('Delete this site and its container? This cannot be undone.')) return;
    await api(`/sites/${id}`, { method: 'DELETE' });
    nav('/dashboard');
  }

  if (!site) return <div className="text-slate-500">Loading…</div>;

  const url = `http://${site.subdomain}.localhost:8081`;
  const webhookUrl = `${API_URL}/webhooks/${site.webhook_token}`;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold">{site.name}</h2>
          <a href={url} target="_blank" rel="noreferrer" className="text-brand-500 hover:underline text-sm">
            {url} ↗
          </a>
        </div>
        <div className="flex gap-2">
          {site.status !== 'running' && <button onClick={() => action('start')} className="px-3 py-1.5 text-sm rounded-md bg-emerald-600 hover:bg-emerald-500">Start</button>}
          {site.status === 'running' && <button onClick={() => action('stop')} className="px-3 py-1.5 text-sm rounded-md bg-amber-600 hover:bg-amber-500">Stop</button>}
          <button onClick={() => action('restart')} className="px-3 py-1.5 text-sm rounded-md bg-slate-700 hover:bg-slate-600">Restart</button>
          {site.git_url && <button onClick={redeploy} className="px-3 py-1.5 text-sm rounded-md bg-brand-600 hover:bg-brand-500">Redeploy</button>}
          <button onClick={destroy} className="px-3 py-1.5 text-sm rounded-md bg-red-600 hover:bg-red-500">Delete</button>
        </div>
      </div>

      {err && <div className="text-red-400 text-sm bg-red-500/10 border border-red-500/30 rounded-md px-3 py-2">{err}</div>}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-slate-400">CPU</div>
            <div className="text-2xl font-semibold">{stats.current?.cpu_pct?.toFixed(1) ?? '—'}<span className="text-base text-slate-500">%</span></div>
          </div>
          <Sparkline values={stats.cpu} max={100} color="#6366f1" />
          <div className="text-xs text-slate-500 mt-1">Limit: {site.cpu_limit} cores</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-2">
            <div className="text-sm text-slate-400">Memory</div>
            <div className="text-2xl font-semibold">{stats.current?.mem_used_mb ?? '—'}<span className="text-base text-slate-500"> MB</span></div>
          </div>
          <Sparkline values={stats.mem} max={100} color="#10b981" />
          <div className="text-xs text-slate-500 mt-1">Limit: {site.mem_limit_mb} MB</div>
        </div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="text-sm text-slate-400 mb-2">Network I/O</div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-xs text-slate-500">RX (received)</div>
            <div className="text-lg font-mono">{((stats.current?.net_rx_bytes || 0) / 1024).toFixed(1)} KB</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">TX (transmitted)</div>
            <div className="text-lg font-mono">{((stats.current?.net_tx_bytes || 0) / 1024).toFixed(1)} KB</div>
          </div>
        </div>
      </div>

      {site.git_url && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
          <div className="text-sm text-slate-400 mb-2">Source repository</div>
          <a href={site.git_url} target="_blank" rel="noreferrer" className="font-mono text-xs text-brand-500 hover:underline break-all">{site.git_url}</a>
          <div className="text-xs text-slate-500 mt-2">First deploy clones, installs and builds the repo — give it a minute, then open the URL above. Use <span className="text-slate-300">Redeploy</span> to pull the latest commit.</div>
        </div>
      )}

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="text-sm text-slate-400 mb-2">Git deploy webhook</div>
        <div className="font-mono text-xs bg-slate-950 border border-slate-800 rounded-md p-3 break-all">{webhookUrl}</div>
        <div className="text-xs text-slate-500 mt-2">POST to this URL to redeploy. Add it as a webhook in your GitHub/GitLab repo settings.</div>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-2">
          <div className="text-sm text-slate-400">Container logs</div>
          <button onClick={loadLogs} className="text-xs text-brand-500 hover:underline">Refresh</button>
        </div>
        <pre className="font-mono text-xs bg-slate-950 border border-slate-800 rounded-md p-3 max-h-72 overflow-auto whitespace-pre-wrap">{logs || 'Click Refresh to load logs.'}</pre>
      </div>

      <div className="text-xs text-slate-600">
        Container ID: <span className="font-mono">{site.container_id?.slice(0, 12) || '—'}</span>
        <span className="mx-2">·</span>
        Template: {site.template}
        <span className="mx-2">·</span>
        Live status: {site.live_status || site.status}
      </div>
    </div>
  );
}
