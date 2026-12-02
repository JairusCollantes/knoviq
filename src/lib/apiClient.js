//Soo this is part where we handle api from the api/
import { supabase } from './supabase';

async function authHeaders() {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function req(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(await authHeaders()), ...(options.headers || {}) };
  const res = await fetch(path, { ...options, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error || body?.detail || `Request failed (${res.status})`);
  if (!body || typeof body !== 'object' || !('data' in body)) {
    throw new Error(`Unexpected response from ${path}. Are the API routes running? Try npm run dev:full.`);
  }
  return body.data;
}

export const api = {
  topics: () => req('/api/topics'),
  lessons: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return req(`/api/lessons${q ? `?${q}` : ''}`);
  },
  lesson: (id) => req(`/api/lessons/${id}`),
  generateLesson: (payload) => req('/api/lessons/generate', { method: 'POST', body: JSON.stringify(payload) }),
  check: (payload) => req('/api/check', { method: 'POST', body: JSON.stringify(payload) }),
  attempts: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return req(`/api/attempts${q ? `?${q}` : ''}`);
  },
  submitAttempt: (payload) => req('/api/attempts', { method: 'POST', body: JSON.stringify(payload) }),
  attempt: (id) => req(`/api/attempts/${id}`),
  profile: () => req('/api/profile'),
  updateProfile: (payload) => req('/api/profile', { method: 'PATCH', body: JSON.stringify(payload) }),
  exportAccount: () => req('/api/account/export'),
  deleteAccount: () => req('/api/account', { method: 'DELETE' }),
};
