// Simple in-memory cache with stale-while-revalidate
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const cache = new Map();

function getCache(key) {
  const entry = cache.get(key);
  if (!entry) return null;
  const isFresh = Date.now() - entry.timestamp < CACHE_TTL;
  return { data: entry.data, isFresh };
}

function setCache(key, data) {
  cache.set(key, { data, timestamp: Date.now() });
}

function invalidateCache(pattern) {
  for (const key of cache.keys()) {
    if (key.startsWith(pattern)) cache.delete(key);
  }
}

async function authHeaders() {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data?.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function req(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(await authHeaders()), ...(options.headers || {}) };
  
  const cacheKey = path + JSON.stringify(options);
  const cached = getCache(cacheKey);
  
  // Return stale data immediately if available
  if (cached?.data && !options.method) {
    // Trigger background revalidation if stale
    if (!cached.isFresh) {
      fetch(path, { ...options, headers })
        .then(res => res.json())
        .then(body => {
          if (body?.data) setCache(cacheKey, body.data);
        })
        .catch(() => {});
    }
    return cached.data;
  }

  const res = await fetch(path, { ...options, headers });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(body?.error || body?.detail || `Request failed (${res.status})`);
  if (!body || typeof body !== 'object' || !('data' in body)) {
    throw new Error(`Unexpected response from ${path}. Are the API routes running? Try npm run dev:full.`);
  }
  
  // Only cache GET requests
  if (!options.method || options.method === 'GET') {
    setCache(cacheKey, body.data);
  }
  return body.data;
}

import { supabase } from './supabase';

export const api = {
  topics: () => req('/api/topics'),
  lessons: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return req(`/api/lessons${q ? `?${q}` : ''}`);
  },
  lesson: (id) => req(`/api/lessons/${id}`),
  deleteLesson: (id) => req(`/api/lessons/${id}`, { method: 'DELETE' }),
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

export function invalidateApi(pattern) {
  invalidateCache(pattern);
}