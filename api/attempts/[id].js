import { serviceDb, getUser, requireMethod, ok, fail, serverFail } from '../_supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const id = req.query?.id;
  if (!id) return fail(res, 400, 'Missing attempt id');

  const { data, error } = await serviceDb()
    .from('attempts')
    .select('id, lesson_id, answers, score_pct, correct_count, total, created_at, lessons (title, difficulty, topics (name, color, icon))')
    .eq('id', id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) return serverFail(res, error);
  if (!data) return fail(res, 404, 'Attempt not found');

  const lesson = data.lessons || {};
  const topic = lesson.topics || {};

  return ok(res, {
    attempt: {
      id: data.id,
      lessonId: data.lesson_id,
      lessonTitle: lesson.title || '',
      topicName: topic.name || '',
      topicColor: topic.color || '#5f9de8',
      topicIcon: topic.icon || 'BookOpen',
      difficulty: lesson.difficulty || '',
      answers: data.answers || [],
      scorePct: data.score_pct,
      correctCount: data.correct_count,
      total: data.total,
      createdAt: data.created_at,
    },
  });
}
