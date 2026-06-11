const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000';

function token() { return localStorage.getItem('minihost_token'); }

export async function api(path, opts = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token() ? { Authorization: `Bearer ${token()}` } : {}),
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  let body; try { body = JSON.parse(text); } catch { body = text; }
  if (!res.ok) {
    if (res.status === 401 && token()) {
      localStorage.removeItem('minihost_token');
      localStorage.removeItem('minihost_user');
      window.dispatchEvent(new Event('minihost:unauthorized'));
    }
    throw new Error((body && body.error) || res.statusText);
  }
  return body;
}

export function statsWsUrl(siteId) {
  const base = API_URL.replace(/^http/, 'ws');
  return `${base}/ws/stats/${siteId}?token=${token()}`;
}

export { API_URL };
