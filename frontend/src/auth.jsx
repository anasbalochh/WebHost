import { createContext, useContext, useEffect, useState } from 'react';
import { api } from './api.js';

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const token = localStorage.getItem('minihost_token');
    const raw = localStorage.getItem('minihost_user');
    if (!token) {
      localStorage.removeItem('minihost_user');
      return null;
    }
    return raw ? JSON.parse(raw) : null;
  });

  useEffect(() => {
    if (user) localStorage.setItem('minihost_user', JSON.stringify(user));
    else localStorage.removeItem('minihost_user');
  }, [user]);

  useEffect(() => {
    function onUnauthorized() { setUser(null); }
    window.addEventListener('minihost:unauthorized', onUnauthorized);
    return () => window.removeEventListener('minihost:unauthorized', onUnauthorized);
  }, []);

  async function login(email, password) {
    const { token, user } = await api('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('minihost_token', token);
    setUser(user);
  }

  async function register(email, password) {
    const { token, user } = await api('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    localStorage.setItem('minihost_token', token);
    setUser(user);
  }

  function logout() {
    localStorage.removeItem('minihost_token');
    setUser(null);
  }

  return (
    <AuthCtx.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthCtx.Provider>
  );
}

export function useAuth() { return useContext(AuthCtx); }
