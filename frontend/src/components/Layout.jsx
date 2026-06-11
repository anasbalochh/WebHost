import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-full flex flex-col">
      <header className="border-b border-slate-800 bg-slate-900/60 backdrop-blur">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 font-semibold">
            <span className="inline-block w-3 h-3 rounded-sm bg-brand-500" />
            MiniHost
          </Link>
          <div className="flex items-center gap-4 text-sm">
            <Link to="/new" className="px-3 py-1.5 rounded-md bg-brand-600 hover:bg-brand-500">+ Deploy</Link>
            <span className="text-slate-400">{user?.email}</span>
            <button onClick={() => { logout(); nav('/'); }} className="text-slate-400 hover:text-white">Logout</button>
          </div>
        </div>
      </header>
      <main className="flex-1 max-w-6xl mx-auto w-full px-6 py-8">
        <Outlet />
      </main>
      <footer className="text-center text-xs text-slate-600 py-6">
        MiniHost — Information Technology Infrastructure project
      </footer>
    </div>
  );
}
