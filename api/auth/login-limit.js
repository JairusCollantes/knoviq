import { serviceDb, requireMethod, ok } from '../_supabase.js';
import { clientIp, consumeRateLimit, tooMany } from '../_rateLimit.js';

// Cheap pre-check for the browser sign-in form. Supabase Auth enforces its own
// per-IP limits as the real backstop; this keeps casual attempts off it.
export default async function handler(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const db = serviceDb();
  if (!(await consumeRateLimit(db, 'login', clientIp(req), 60, 300))) {
    return tooMany(res, 300, 'Too many sign-in attempts. Wait a few minutes and try again.');
  }

  return ok(res, { ok: true });
}
