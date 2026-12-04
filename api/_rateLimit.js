// Fixed-window rate limiting backed by public.consume_rate_limit (see
// supabase/schematics.sql). Keys are hashed so raw emails/IPs aren't stored.
import { createHash } from 'node:crypto';

function hash(value) {
  return createHash('sha256').update(String(value)).digest('hex').slice(0, 32);
}

export function rateKey(scope, identity) {
  return `${scope}:${hash(identity)}`;
}

export function clientIp(req) {
  const forwarded = req.headers?.['x-forwarded-for'];
  const value = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return (
    value?.split(',')[0]?.trim() ||
    req.headers?.['x-real-ip'] ||
    req.socket?.remoteAddress ||
    'unknown'
  );
}

// Returns false when the caller is over the limit. Fails open on a missing
// migration or a transient database error so an outage can't lock everyone out.
export async function consumeRateLimit(db, scope, identity, limit, windowSeconds) {
  const { data, error } = await db.rpc('consume_rate_limit', {
    p_key: rateKey(scope, identity),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });

  if (error) {
    console.error(`[rate-limit] ${scope} check failed:`, error.message);
    return true;
  }

  return data !== false;
}

export function tooMany(res, windowSeconds, message = 'Too many requests. Try again shortly.') {
  res.setHeader('Retry-After', String(windowSeconds));
  return res.status(429).json({ error: message });
}
