import test from 'node:test';
import assert from 'node:assert/strict';
import { fetchWithRetry } from '../api/_retry.js';

test('fetchWithRetry succeeds on first try', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  const response = await fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch });
  assert.equal(calls, 1);
  assert.equal(response.status, 200);
});

test('fetchWithRetry retries on 500 then succeeds', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls === 1) {
      return new Response('Server Error', { status: 500 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  const response = await fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch });
  assert.equal(calls, 2);
  assert.equal(response.status, 200);
});

test('fetchWithRetry retries on network error then succeeds', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls === 1) {
      throw new Error('Network error');
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  const response = await fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch });
  assert.equal(calls, 2);
  assert.equal(response.status, 200);
});

test('fetchWithRetry exhausts retries and returns last error response', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return new Response('Server Error', { status: 500 });
  };

  const response = await fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch });
  assert.equal(calls, 3); // initial + 2 retries
  assert.equal(response.status, 500);
});

test('fetchWithRetry exhausts retries and throws on network error', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    throw new Error('Network error');
  };

  await assert.rejects(
    fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch }),
    /Network error/
  );
  assert.equal(calls, 3); // initial + 2 retries
});

test('fetchWithRetry does not retry on 400', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    return new Response('Bad Request', { status: 400 });
  };

  const response = await fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch });
  assert.equal(calls, 1);
  assert.equal(response.status, 400);
});

test('fetchWithRetry retries on 429', async () => {
  let calls = 0;
  const mockFetch = async () => {
    calls++;
    if (calls <= 2) {
      return new Response('Too Many Requests', { status: 429 });
    }
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { 'content-type': 'application/json' } });
  };

  const response = await fetchWithRetry('http://test', {}, { maxRetries: 2, baseDelayMs: 1, fetch: mockFetch });
  assert.equal(calls, 3);
  assert.equal(response.status, 200);
});

// Patch fetch for testing
const originalFetch = global.fetch;
global.fetch = async (url, options) => {
  // This won't be called because we inject mockFetch in config
  return originalFetch(url, options);
};