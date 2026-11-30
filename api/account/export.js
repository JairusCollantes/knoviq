import { serviceDb, getUser, requireMethod, ok, fail, serverFail } from '../_supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const db = serviceDb();

  const [profileResult, topicsResult, lessonsResult, attemptsResult, jobsResult] = await Promise.all([
    db.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    db.from('topics').select('*').eq('owner_id', user.id),
    db.from('lessons').select('*').eq('created_by', user.id),
    db.from('attempts').select('*').eq('user_id', user.id).order('created_at'),
    db.from('generation_jobs').select('*').eq('user_id', user.id).order('created_at'),
  ]);

  for (const result of [profileResult, topicsResult, lessonsResult, attemptsResult, jobsResult]) {
    if (result.error) return serverFail(res, result.error);
  }

  const lessons = lessonsResult.data || [];
  const lessonIds = lessons.map((lesson) => lesson.id);

  let questions = [];
  if (lessonIds.length) {
    const { data, error } = await db.from('questions').select('*').in('lesson_id', lessonIds);
    if (error) return serverFail(res, error);
    questions = data || [];
  }

  const date = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Disposition', `attachment; filename="knoviq-data-${date}.json"`);

  return ok(res, {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      createdAt: user.created_at,
    },
    profile: profileResult.data || null,
    topics: topicsResult.data || [],
    lessons,
    questions,
    attempts: attemptsResult.data || [],
    generationJobs: jobsResult.data || [],
  });
}
