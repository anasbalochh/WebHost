import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const statusColor = {
  running: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30',
  stopped: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
  creating: 'text-sky-400 bg-sky-500/10 border-sky-500/30',
};

export default function Dashboard() {
  const [sites, setSites] = useState([]);
  const [loading, setLoading] = useState(true);

  async function refresh() {
    setLoading(true);
    try { setSites(await api('/sites')); } finally { setLoading(false); }
  }
  useEffect(() => { refresh(); }, []);

  const running = sites.filter(s => s.status === 'running').length;
  const totalMem = sites.reduce((a, s) => a + (s.mem_limit_mb || 0), 0);
  const totalCpu = sites.reduce((a, s) => a + (s.cpu_limit || 0), 0);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-semibold">Hosted sites</h2>
        <button onClick={refresh} className="text-sm text-slate-400 hover:text-white">↻ refresh</button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        {[
          { label: 'Total sites', value: sites.length },
          { label: 'Running', value: running },
          { label: 'CPU allocated', value: `${totalCpu.toFixed(1)} cores` },
          { label: 'RAM allocated', value: `${totalMem} MB` },
        ].map(stat => (
          <div key={stat.label} className="bg-slate-900 border border-slate-800 rounded-xl px-4 py-3">
            <div className="text-xs text-slate-500">{stat.label}</div>
            <div className="text-xl font-semibold mt-0.5">{stat.value}</div>
          </div>
        ))}
      </div>

      {loading && <div className="text-slate-500">Loading…</div>}

      {!loading && sites.length === 0 && (
        <div className="border border-dashed border-slate-700 rounded-xl p-12 text-center text-slate-400">
          <p className="mb-3">No sites yet.</p>
          <Link to="/new" className="inline-block px-4 py-2 rounded-md bg-brand-600 hover:bg-brand-500 text-white">Deploy your first site</Link>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {sites.map(s => (
          <Link key={s.id} to={`/sites/${s.id}`}
            className="block bg-slate-900 border border-slate-800 hover:border-brand-500/60 rounded-xl p-5 transition">
            <div className="flex items-start justify-between mb-2">
              <div>
                <div className="font-medium">{s.name}</div>
                <div className="text-xs text-slate-500">{s.subdomain}.localhost:8081</div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full border ${statusColor[s.status] || 'text-slate-400 border-slate-700'}`}>
                {s.status}
              </span>
            </div>
            <div className="text-xs text-slate-500 mt-3">
              <span className="uppercase tracking-wide">{s.template}</span>
              <span className="mx-1">·</span>
              {s.cpu_limit} CPU · {s.mem_limit_mb} MB
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
