// Server-side Supabase helpers for Vercel functions.
import { createClient } from '@supabase/supabase-js';

export function serviceDb() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error('Missing SUPABASE_URL / SUPABASE_SECRET_KEY');
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function getUser(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  const url = process.env.SUPABASE_URL;
  const anon =
    process.env.SUPABASE_PUBLISHABLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !anon) return null;
  const client = createClient(url, anon, { auth: { persistSession: false } });
  const { data } = await client.auth.getUser(token);
  return data?.user || null;
}

export function requireMethod(req, res, methods) {
  if (!methods.includes(req.method)) {
    res.status(405).json({ error: `Method ${req.method} not allowed` });
    return false;
  }
  return true;
}

export function ok(res, data) {
  return res.status(200).json({ data });
}

export function fail(res, status, message) {
  return res.status(status).json({ error: message });
}

// Log the real error server-side but never leak database/provider details to
// the browser.
export function serverFail(res, error) {
  console.error('[api] server error:', error);
  return res.status(500).json({ error: 'Something went wrong on our end. Please try again.' });
}

export function parseBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return req.body;
}
