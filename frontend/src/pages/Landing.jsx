import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

const features = [
  {
    title: 'Vercel-style Git deploys',
    body: 'Paste a public Git URL. MiniHost clones, builds and serves it automatically — static sites and Node apps alike.',
    icon: '⚡',
  },
  {
    title: 'Real Docker isolation',
    body: 'Every site runs in its own container with CPU and RAM quotas. Not a CDN proxy — actual isolated hosting.',
    icon: '📦',
  },
  {
    title: 'Live resource monitoring',
    body: 'Real-time CPU, memory and network graphs streamed straight from the Docker stats API over WebSockets.',
    icon: '📈',
  },
];

const steps = [
  { n: '1', t: 'Paste your repo', d: 'Drop in any public Git URL or pick a ready-made template.' },
  { n: '2', t: 'We containerize it', d: 'A dedicated Docker container is built and wired through Nginx.' },
  { n: '3', t: 'Go live instantly', d: 'Your site is served on its own subdomain with live metrics.' },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <div className="min-h-full">
      <header className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-lg">
          <span className="inline-block w-3.5 h-3.5 rounded-sm bg-brand-500" />
          MiniHost
        </div>
        <nav className="flex items-center gap-3 text-sm">
          {user ? (
            <Link to="/dashboard" className="px-4 py-2 rounded-md bg-brand-600 hover:bg-brand-500">Go to dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="px-3 py-2 text-slate-300 hover:text-white">Log in</Link>
              <Link to="/register" className="px-4 py-2 rounded-md bg-brand-600 hover:bg-brand-500">Get started</Link>
            </>
          )}
        </nav>
      </header>

      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-brand-600/20 via-slate-950 to-slate-950" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 -z-10 h-72 w-[40rem] rounded-full bg-brand-500/20 blur-3xl" />
        <div className="max-w-3xl mx-auto px-6 pt-20 pb-24 text-center">
          <div className="inline-block text-xs font-medium px-3 py-1 rounded-full border border-brand-500/40 bg-brand-500/10 text-brand-300 mb-6">
            Self-hosted · Open source · Docker-powered
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
            Deploy any website in seconds,<br className="hidden md:block" />
            in its own container.
          </h1>
          <p className="mt-5 text-lg text-slate-400">
            MiniHost is a mini web-hosting platform like Vercel — paste a Git URL and we clone,
            build and host it in an isolated Docker container with live resource monitoring.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link to={user ? '/dashboard' : '/register'} className="px-6 py-3 rounded-md bg-brand-600 hover:bg-brand-500 font-medium">
              {user ? 'Open dashboard' : 'Start deploying — free'}
            </Link>
            <Link to="/login" className="px-6 py-3 rounded-md border border-slate-700 hover:border-slate-500 text-slate-200">
              Log in
            </Link>
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-3 gap-5">
          {features.map(f => (
            <div key={f.title} className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 hover:border-brand-500/50 transition">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-semibold text-lg">{f.title}</h3>
              <p className="text-sm text-slate-400 mt-2 leading-relaxed">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="max-w-5xl mx-auto px-6 pb-24">
        <h2 className="text-center text-2xl font-semibold mb-10">How it works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map(s => (
            <div key={s.n} className="text-center">
              <div className="mx-auto w-11 h-11 rounded-full bg-brand-600/20 border border-brand-500/40 text-brand-300 flex items-center justify-center font-semibold mb-4">{s.n}</div>
              <h3 className="font-medium">{s.t}</h3>
              <p className="text-sm text-slate-400 mt-1.5">{s.d}</p>
            </div>
          ))}
        </div>
        <div className="text-center mt-12">
          <Link to={user ? '/dashboard' : '/register'} className="px-6 py-3 rounded-md bg-brand-600 hover:bg-brand-500 font-medium inline-block">
            {user ? 'Open dashboard' : 'Create your account'}
          </Link>
        </div>
      </section>

      <footer className="border-t border-slate-800/80 text-center text-xs text-slate-600 py-8">
        MiniHost — Containerized mini web hosting · Information Technology Infrastructure project
      </footer>
    </div>
  );
}
