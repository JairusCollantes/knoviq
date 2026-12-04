import test from 'node:test';
import assert from 'node:assert/strict';
import { clientIp, consumeRateLimit, rateKey } from '../api/_rateLimit.js';

test('rateKey is stable, scoped, and does not expose the identity', () => {
  const key = rateKey('login', 'person@example.com');
  assert.equal(key, rateKey('login', 'person@example.com'));
  assert.notEqual(key, rateKey('login', 'other@example.com'));
  assert.notEqual(key, rateKey('check', 'person@example.com'));
  assert.ok(!key.includes('person@example.com'));
  assert.match(key, /^login:[a-f0-9]{32}$/);
});

test('clientIp takes the first forwarded address', () => {
  assert.equal(clientIp({ headers: { 'x-forwarded-for': '203.0.113.9, 10.0.0.1' } }), '203.0.113.9');
  assert.equal(clientIp({ headers: { 'x-real-ip': '198.51.100.4' } }), '198.51.100.4');
  assert.equal(clientIp({ headers: {}, socket: { remoteAddress: '127.0.0.1' } }), '127.0.0.1');
  assert.equal(clientIp({ headers: {} }), 'unknown');
});

test('consumeRateLimit calls the SQL function and reports the decision', async () => {
  const calls = [];
  const db = {
    rpc: async (fn, args) => {
      calls.push({ fn, args });
      return { data: true, error: null };
    },
  };

  assert.equal(await consumeRateLimit(db, 'check', 'user-1', 60, 60), true);
  assert.deepEqual(calls, [
    {
      fn: 'consume_rate_limit',
      args: { p_key: rateKey('check', 'user-1'), p_limit: 60, p_window_seconds: 60 },
    },
  ]);

  const blocked = { rpc: async () => ({ data: false, error: null }) };
  assert.equal(await consumeRateLimit(blocked, 'check', 'user-1', 60, 60), false);
});

test('consumeRateLimit fails open if the database check errors', async () => {
  const original = console.error;
  console.error = () => {};
  try {
    const db = { rpc: async () => ({ data: null, error: { message: 'missing function' } }) };
    assert.equal(await consumeRateLimit(db, 'check', 'user-1', 60, 60), true);
  } finally {
    console.error = original;
  }
});
