'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import axios from 'axios';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '';

interface User {
  id: string;
  email: string;
  name?: string | null;
  avatar_url?: string | null;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name?: string) => Promise<void>;
  googleLogin: () => void;
  logout: () => Promise<void>;
  setSession: (token: string, user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const setSession = (token: string, user: User) => {
    localStorage.setItem('access_token', token);
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    setUser(user);
  };

  const clearSession = () => {
    localStorage.removeItem('access_token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  // Initial check: URL token > localStorage token > refresh token
  useEffect(() => {
    const bootstrap = async () => {
      try {
        // 1. Check if URL has access_token (from OAuth redirect)
        const params = new URLSearchParams(window.location.search);
        const urlToken = params.get('access_token');
        if (urlToken) {
          const userRes = await fetch(`${API_BASE}/api/auth/me`, {
            headers: { Authorization: `Bearer ${urlToken}` },
          });
          if (userRes.ok) {
            const userData = await userRes.json();
            setSession(urlToken, userData);
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
        }

        // 2. Try stored access token
        const storedToken = localStorage.getItem('access_token');
        if (storedToken) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${storedToken}`;
          const userRes = await fetch(`${API_BASE}/api/auth/me`);
          if (userRes.ok) {
            const userData = await userRes.json();
            setUser(userData);
            return;
          } else {
            // Invalid stored token, clear it
            localStorage.removeItem('access_token');
            delete axios.defaults.headers.common['Authorization'];
          }
        }

        // 3. Try refresh token
        const refreshRes = await fetch(`${API_BASE}/api/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        if (refreshRes.ok) {
          const { access_token } = await refreshRes.json();
          localStorage.setItem('access_token', access_token);
          axios.defaults.headers.common['Authorization'] = `Bearer ${access_token}`;
          const userRes = await fetch(`${API_BASE}/api/auth/me`, {
            headers: { Authorization: `Bearer ${access_token}` },
          });
          if (userRes.ok) {
            const userData = await userRes.json();
            setUser(userData);
            return;
          }
        }

        // No valid auth
        clearSession();
      } catch (e) {
        clearSession();
      } finally {
        setLoading(false);
      }
    };
    bootstrap();
  }, []);

  const login = async (email: string, password: string) => {
    const formData = new URLSearchParams();
    formData.append('username', email);
    formData.append('password', password);
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Login failed');
    }
    const data = await res.json();
    setSession(data.access_token, data.user);
  };

  const register = async (email: string, password: string, name?: string) => {
    const res = await fetch(`${API_BASE}/api/auth/register`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, name }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Registration failed');
    }
    const data = await res.json();
    setSession(data.access_token, data.user);
  };

  const googleLogin = () => {
    window.location.href = `${API_BASE}/api/auth/google`;
  };

  const logout = async () => {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    });
    clearSession();
    window.location.href = '/login';
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout, setSession }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
