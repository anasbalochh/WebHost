import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setErr(''); setLoading(true);
    try { await register(email, password); nav('/dashboard'); }
    catch (e) { setErr(e.message); }
    finally { setLoading(false); }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center justify-center gap-2 font-semibold text-lg mb-6">
          <span className="inline-block w-3.5 h-3.5 rounded-sm bg-brand-500" />
          MiniHost
        </Link>
        <form onSubmit={onSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-4">
          <h2 className="text-xl font-semibold">Create your account</h2>
          <p className="text-sm text-slate-500 -mt-2">Start deploying sites in seconds — it's free.</p>
          <input type="email" placeholder="Email" required value={email} onChange={e => setEmail(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          <input type="password" placeholder="Password (min 6 characters)" required minLength={6} value={password} onChange={e => setPassword(e.target.value)}
            className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-brand-500" />
          {err && <div className="text-red-400 text-sm">{err}</div>}
          <button disabled={loading} className="w-full py-2.5 rounded-md bg-brand-600 hover:bg-brand-500 disabled:opacity-60 font-medium">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
          <div className="text-sm text-slate-400 text-center">
            Already have an account? <Link to="/login" className="text-brand-500 hover:underline">Log in</Link>
          </div>
        </form>
      </div>
    </div>
  );
}
