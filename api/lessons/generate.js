import { randomUUID } from 'node:crypto';
import { serviceDb, getUser, requireMethod, ok, fail, serverFail, parseBody } from '../_supabase.js';
import { consumeRateLimit, tooMany } from '../_rateLimit.js';
import { parseLesson, topicStyle } from '../_lesson.js';
import { fetchWithRetry } from '../_retry.js';

const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];

export const config = { maxDuration: 60 };

async function buildLesson(db, user, topic, difficulty) {
  const workerUrl = process.env.AI_WORKER_URL;
  if (!workerUrl) {
    const error = new Error('AI_WORKER_URL is not set');
    error.status = 503;
    error.userMessage = 'Lesson generation is not configured yet.';
    throw error;
  }

  const response = await fetchWithRetry(workerUrl, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-worker-secret': process.env.AI_WORKER_SECRET || '',
    },
    body: JSON.stringify({ topic, difficulty }),
  }, { maxRetries: 2, baseDelayMs: 1000 });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(payload.error || `Worker failed (${response.status})`);

  const generated = parseLesson(payload.text);

  // Only reuse a topic this user can actually see in /api/topics, otherwise a
  // lesson would be filed under a topic missing from their library.
  const { data: matches, error: findError } = await db
    .from('topics')
    .select('id')
    .ilike('name', topic.replace(/[\\%_]/g, '\\$&'))
    .or(`owner_id.is.null,owner_id.eq.${user.id}`)
    .limit(1);
  if (findError) throw findError;

  let topicId = matches?.[0]?.id;
  if (!topicId) {
    const style = topicStyle(topic);
    const { data: created, error: topicError } = await db
      .from('topics')
      .insert({ id: randomUUID(), name: topic, color: style.color, icon: style.icon, owner_id: user.id })
      .select('id')
      .single();
    if (topicError) throw topicError;
    topicId = created.id;
  }

  const id = randomUUID();
  const { error: lessonError } = await db.from('lessons').insert({
    id,
    topic_id: topicId,
    title: generated.title,
    difficulty,
    introduction: generated.introduction,
    concepts: generated.concepts,
    created_by: user.id,
  });
  if (lessonError) throw lessonError;

  const { error: questionsError } = await db.from('questions').insert(
    generated.questions.map((question) => ({ ...question, lesson_id: id }))
  );
  if (questionsError) {
    await db.from('lessons').delete().eq('id', id);
    throw questionsError;
  }

  return { id, title: generated.title, topicId, difficulty };
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const body = parseBody(req);
  const topic = typeof body.topic === 'string' ? body.topic.trim().slice(0, 80) : '';
  if (!topic) return fail(res, 400, 'Tell us what you want to learn.');
  const difficulty = DIFFICULTIES.includes(body.difficulty) ? body.difficulty : 'beginner';

  const db = serviceDb();

  // The daily quota below is the real limit; this just stops rapid retries
  // (failed generations refund the daily slot). Skip for tester/owner roles.
  const { data: profile } = await db
    .from('profiles')
    .select('plan')
    .eq('id', user.id)
    .single();

  const bypassRoles = ['tester', 'owner'];
  if (!bypassRoles.includes(profile?.plan) && !(await consumeRateLimit(db, 'generate', user.id, 5, 600))) {
    return tooMany(res, 600, 'Too many generation attempts. Wait a few minutes and try again.');
  }

  // Claim today's slot first so a double click can't spend two AI calls.
  // We use a dynamic day: if they are a tester/owner, we leave it null so they can generate again.
  const isBypass = bypassRoles.includes(profile?.plan);
  const { data: job, error: jobError } = await db
    .from('generation_jobs')
    .insert({ 
      user_id: user.id, 
      topic_input: topic, 
      status: 'pending',
      day: isBypass ? null : new Date().toISOString().slice(0, 10) 
    })
    .select('id')
    .single();

  if (jobError?.code === '23505') return fail(res, 429, 'You already generated a lesson today.');
  if (jobError) return serverFail(res, jobError);

  let lesson;
  try {
    lesson = await buildLesson(db, user, topic, difficulty);
  } catch (err) {
    console.error('[generate] failed', err);
    // Nulling `day` refunds the slot but keeps the failed job (see schematics).
    const { error } = await db
      .from('generation_jobs')
      .update({ status: 'error', error: String(err.message || err).slice(0, 500), day: null })
      .eq('id', job.id);
    if (error) console.error('[generate] could not refund job', error);

    if (err.status) return fail(res, err.status, err.userMessage);
    return fail(res, 502, 'The lesson generator failed. Your daily slot was not used - try again.');
  }

  const { error: doneError } = await db
    .from('generation_jobs')
    .update({ 
      status: 'ok',
      day: isBypass ? null : new Date().toISOString().slice(0, 10) 
    })
    .eq('id', job.id);
  if (doneError) console.error('[generate] could not mark job ok', doneError);

  return ok(res, { lesson });
}
