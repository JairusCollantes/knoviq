const MODEL = 'kilo-auto/free';
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

const SYSTEM_PROMPT = `You write short interactive study lessons. Reply with a single JSON object and nothing else:
{
  "title": string (max 80 chars),
  "introduction": string (2-4 sentences),
  "concepts": [{ "title": string, "explanation": string }],
  "questions": [ ... ]
}
Write exactly 4 concepts and exactly 15 questions. Every question object must include "type", "question" and a non-empty "explanation" that says why the answer is right. Mix them in this order:
- Questions 1-6: { "type": "multiple_choice", "question": string, "options": [4 distinct strings], "answer": "one of the options", "explanation": string }
- Questions 7-9: { "type": "true_false", "question": string, "options": ["True", "False"], "answer": "True" or "False", "explanation": string }
- Questions 10-12: { "type": "fill_blank", "question": string containing ___, "answer": string, "accepted_answers": [short alternative spellings], "explanation": string }
- Questions 13-15: { "type": "matching", "question": string, "pairs": [exactly 4 objects { "left": string, "right": string }], "explanation": string }
Answers must be short and unambiguous. Never omit "explanation". Only use these four types.`;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

async function fetchWithRetry(url, options, config = {}) {
  const {
    maxRetries = 2,
    baseDelayMs = 500,
    maxDelayMs = 5000,
    retryStatuses = [429, 500, 502, 503, 504],
  } = config;

  let lastError;
  let lastResponse;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await fetch(url, options);
      lastResponse = response;

      const shouldRetry = retryStatuses.includes(response.status);
      if (!shouldRetry || attempt === maxRetries) {
        return response;
      }

      lastError = new Error(`HTTP ${response.status}`);
    } catch (err) {
      lastError = err;
      if (attempt === maxRetries) break;
    }

    const delay = Math.min(
      baseDelayMs * 2 ** attempt + Math.random() * 500,
      maxDelayMs
    );
    await new Promise((r) => setTimeout(r, delay));
  }

  if (lastResponse) return lastResponse;
  throw lastError;
}

export default {
  async fetch(req, env) {
    if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (req.headers.get('x-worker-secret') !== env.WORKER_SECRET) return json({ error: 'Forbidden' }, 403);

    const { topic, difficulty = 'beginner' } = await req.json().catch(() => ({}));
    if (typeof topic !== 'string' || !topic.trim() || topic.length > 80) {
      return json({ error: 'Topic must be 1-80 characters' }, 400);
    }
    if (!DIFFICULTIES.includes(difficulty)) return json({ error: 'Unknown difficulty' }, 400);

    // const upstream = await fetchWithRetry('https://api.groq.com/openai/v1/chat/completions', {
    //   method: 'POST',
    //   headers: {
    //     authorization: `Bearer ${env.GROQ_API_KEY}`,
    //     'content-type': 'application/json',
    //   },
    //   body: JSON.stringify({
    //     model: MODEL,
    //     temperature: 0.4,
    //     max_completion_tokens: 6000,
    //     reasoning_effort: 'low',
    //     response_format: { type: 'json_object' },
    //     messages: [
    //       { role: 'system', content: SYSTEM_PROMPT },
    //       { role: 'user', content: `Topic: ${topic}\nDifficulty: ${difficulty}` },
    //     ],
    //   }),
    //   // 15 questions is a long completion; keep this under the Vercel maxDuration.
    //   signal: AbortSignal.timeout(45000),
    // }, { maxRetries: 2, baseDelayMs: 500, maxDelayMs: 5000 });

    const upstream = await fetchWithRetry('https://api.kilo.ai/api/gateway/chat/completions', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        max_completion_tokens: 6000,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `Topic: ${topic}\nDifficulty: ${difficulty}` },
        ],
      }),
      signal: AbortSignal.timeout(45000),
    }, { maxRetries: 2, baseDelayMs: 500, maxDelayMs: 5000 });

    if (!upstream.ok) {
      console.error('[worker] kilo failed', upstream.status, await upstream.text());
      return json({ error: `Generator failed (${upstream.status})` }, 502);
    }

    const data = await upstream.json();
    return json({ text: data.choices?.[0]?.message?.content ?? '' });
  },
};
