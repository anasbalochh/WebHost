import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';

const SUBDOMAIN_RE = /^[a-z0-9](?:[a-z0-9-]{0,30}[a-z0-9])?$/;

function slugify(s) {
  return s.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 28);
}

function repoToName(url) {
  const m = url.match(/\/([^/]+?)(?:\.git)?\/?$/);
  return m ? m[1] : '';
}

export default function NewSite() {
  const nav = useNavigate();
  const [mode, setMode] = useState('git'); // 'git' | 'template'
  const [templates, setTemplates] = useState([]);
  const [name, setName] = useState('');
  const [subdomain, setSubdomain] = useState('');
  const [gitUrl, setGitUrl] = useState('');
  const [template, setTemplate] = useState('');
  const [cpu, setCpu] = useState(0.5);
  const [mem, setMem] = useState(256);
  const [err, setErr] = useState('');
  const [deploying, setDeploying] = useState(false);

  useEffect(() => {
    api('/sites/templates').then(t => {
      const ts = t.filter(x => x.key !== 'git');
      setTemplates(ts);
      if (ts[0]) setTemplate(ts[0].key);
    });
  }, []);

  function onGitUrl(v) {
    setGitUrl(v);
    const repo = repoToName(v.trim());
    if (repo && !subdomain) setSubdomain(slugify(repo));
    if (repo && !name) setName(repo);
  }

  function randomSubdomain() {
    setSubdomain(`site-${Math.random().toString(36).slice(2, 7)}`);
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!SUBDOMAIN_RE.test(subdomain)) {
      setErr('Subdomain must be lowercase letters, numbers, and hyphens (not at the start or end).');
      return;
    }
    setErr(''); setDeploying(true);
    try {
      const payload = mode === 'git'
        ? { name, subdomain, git_url: gitUrl, cpu_limit: cpu, mem_limit_mb: mem }
        : { name, subdomain, template, cpu_limit: cpu, mem_limit_mb: mem };
      const site = await api('/sites', { method: 'POST', body: JSON.stringify(payload) });
      nav(`/sites/${site.id}`);
    } catch (e) { setErr(e.message); }
    finally { setDeploying(false); }
  }

  return (
    <div className="max-w-2xl">
      <h2 className="text-2xl font-semibold mb-1">Deploy a site</h2>
      <p className="text-slate-500 text-sm mb-6">Paste a public Git repo and we clone, build and host it in its own Docker container — no signup required.</p>

      <div className="flex gap-2 mb-5">
        <button type="button" onClick={() => setMode('git')}
          className={`px-4 py-2 rounded-md text-sm border ${mode === 'git' ? 'border-brand-500 bg-brand-500/10 text-white' : 'border-slate-700 text-slate-400 hover:border-slate-600'}`}>
          From Git URL
        </button>
        <button type="button" onClick={() => setMode('template')}
          className={`px-4 py-2 rounded-md text-sm border ${mode === 'template' ? 'border-brand-500 bg-brand-500/10 text-white' : 'border-slate-700 text-slate-400 hover:border-slate-600'}`}>
          From template
        </button>
      </div>

      <form onSubmit={onSubmit} className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-5">

        {mode === 'git' && (
          <div>
            <label className="block text-sm text-slate-400 mb-1">Git repository URL</label>
            <input required value={gitUrl} onChange={e => onGitUrl(e.target.value)} placeholder="https://github.com/user/my-site"
              className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 font-mono text-sm focus:outline-none focus:ring-2 focus:ring-brand-500" />
            <p className="text-xs text-slate-500 mt-1">Works with static sites (HTML/CSS/JS) and Node apps with a <span className="font-mono">build</span> or <span className="font-mono">start</span> script.</p>
          </div>
        )}

        <div>
          <label className="block text-sm text-slate-400 mb-1">Site name</label>
          <input required value={name} onChange={e => setName(e.target.value)} placeholder="My Portfolio"
            className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500" />
        </div>

        <div>
          <label className="block text-sm text-slate-400 mb-1">Subdomain</label>
          <div className="flex items-center">
            <input required value={subdomain} onChange={e => setSubdomain(e.target.value.toLowerCase())} placeholder="myportfolio"
              className="flex-1 bg-slate-800 border border-slate-700 rounded-l-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500" />
            <span className="px-3 py-2 bg-slate-800 border border-l-0 border-slate-700 text-slate-400 text-sm">.localhost:8081</span>
            <button type="button" onClick={randomSubdomain} className="px-3 py-2 bg-slate-700 border border-l-0 border-slate-700 rounded-r-md text-slate-300 text-sm hover:bg-slate-600">random</button>
          </div>
        </div>

        {mode === 'template' && (
          <div>
            <label className="block text-sm text-slate-400 mb-2">Template</label>
            <div className="grid grid-cols-2 gap-2">
              {templates.map(t => (
                <button type="button" key={t.key} onClick={() => setTemplate(t.key)}
                  className={`text-left p-3 rounded-lg border ${template === t.key ? 'border-brand-500 bg-brand-500/10' : 'border-slate-700 bg-slate-800/40 hover:border-slate-600'}`}>
                  <div className="font-medium text-sm">{t.label}</div>
                  <div className="text-xs text-slate-500 mt-1">{t.description}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm text-slate-400 mb-1">CPU limit (cores)</label>
            <input type="number" step="0.1" min="0.1" max="2" value={cpu} onChange={e => setCpu(+e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2" />
          </div>
          <div>
            <label className="block text-sm text-slate-400 mb-1">RAM limit (MB)</label>
            <input type="number" step="64" min="64" max="2048" value={mem} onChange={e => setMem(+e.target.value)}
              className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2" />
          </div>
        </div>

        {err && <div className="text-red-400 text-sm">{err}</div>}

        <button disabled={deploying} className="w-full py-2.5 rounded-md bg-brand-600 hover:bg-brand-500 disabled:opacity-60 font-medium">
          {deploying ? 'Deploying — provisioning container, wiring Nginx…' : 'Deploy'}
        </button>
      </form>
    </div>
  );
}
