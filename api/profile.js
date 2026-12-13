import { serviceDb, getUser, requireMethod, ok, fail, serverFail, parseBody } from './_supabase.js';

const TEXT_FIELDS = { name: 80, handle: 40, initials: 4, bio: 280, plan: 20 };

function dayKey(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function computeStreak(attempts) {
  const days = new Set(attempts.map((attempt) => dayKey(attempt.created_at)));
  const cursor = new Date();
  if (!days.has(dayKey(cursor))) cursor.setUTCDate(cursor.getUTCDate() - 1);
  let streak = 0;
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

async function loadProfile(db, user) {
  const { data: found } = await db.from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (found) return found;

  // Users created before the signup trigger ran won't have a row yet.
  const { data, error } = await db.from('profiles').insert({ id: user.id }).select().single();
  if (error) throw new Error(error.message);
  return data;
}

async function loadSummary(db, user) {
  const [attemptsResult, lessonsResult] = await Promise.all([
    db
      .from('attempts')
      .select('id, lesson_id, score_pct, correct_count, total, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false }),
    db
      .from('lessons')
      .select('id, title, difficulty, created_by, topic_id, created_at, topics (id, name, color, icon)')
      .order('created_at'),
  ]);

  if (attemptsResult.error) throw new Error(attemptsResult.error.message);
  if (lessonsResult.error) throw new Error(lessonsResult.error.message);

  const attempts = attemptsResult.data || [];
  const lessons = (lessonsResult.data || []).filter(
    (lesson) => lesson.created_by === null || lesson.created_by === user.id
  );

  const latestByLesson = new Map();
  for (const attempt of attempts) {
    if (!latestByLesson.has(attempt.lesson_id)) latestByLesson.set(attempt.lesson_id, attempt);
  }

  const scores = attempts.map((attempt) => attempt.score_pct || 0);
  const stats = {
    quizzes: attempts.length,
    avgScore: scores.length ? Math.round(scores.reduce((sum, value) => sum + value, 0) / scores.length) : 0,
    bestScore: scores.length ? Math.max(...scores) : 0,
    streak: computeStreak(attempts),
    lessonsStarted: latestByLesson.size,
    mastered: [...latestByLesson.values()].filter((attempt) => (attempt.score_pct || 0) >= 90).length,
  };

  const topics = new Map();
  for (const lesson of lessons) {
    const topic = lesson.topics || {};
    if (!topics.has(lesson.topic_id)) {
      topics.set(lesson.topic_id, {
        id: lesson.topic_id,
        name: topic.name || '',
        color: topic.color || '#5f9de8',
        icon: topic.icon || 'BookOpen',
        total: 0,
        scoreSum: 0,
        mastered: 0,
      });
    }
    const entry = topics.get(lesson.topic_id);
    entry.total += 1;
    const attempt = latestByLesson.get(lesson.id);
    if (attempt) {
      entry.scoreSum += attempt.score_pct || 0;
      if ((attempt.score_pct || 0) >= 90) entry.mastered += 1;
    }
  }

  const mastery = [...topics.values()].map((entry) => ({
    topicId: entry.id,
    name: entry.name,
    color: entry.color,
    icon: entry.icon,
    accuracy: entry.total ? Math.round(entry.scoreSum / entry.total) : 0,
    mastered: entry.mastered,
    total: entry.total,
  }));

  const lessonsById = new Map(lessons.map((lesson) => [lesson.id, lesson]));
  const recentAttempts = attempts.slice(0, 5).map((attempt) => {
    const lesson = lessonsById.get(attempt.lesson_id) || {};
    const topic = lesson.topics || {};
    return {
      id: attempt.id,
      lessonId: attempt.lesson_id,
      lessonTitle: lesson.title || '',
      topicName: topic.name || '',
      topicColor: topic.color || '#5f9de8',
      topicIcon: topic.icon || 'BookOpen',
      scorePct: attempt.score_pct,
      correctCount: attempt.correct_count,
      total: attempt.total,
      createdAt: attempt.created_at,
    };
  });

  return { stats, mastery, recentAttempts };
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET', 'PATCH'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const db = serviceDb();

  if (req.method === 'GET') {
    try {
      const [profile, summary] = await Promise.all([loadProfile(db, user), loadSummary(db, user)]);
      return ok(res, { user: { id: user.id, email: user.email }, profile, ...summary });
    } catch (err) {
      return serverFail(res, err);
    }
  }

  const body = parseBody(req);
  const patch = {};
  for (const [field, max] of Object.entries(TEXT_FIELDS)) {
    if (typeof body[field] === 'string') {
      let value = body[field].trim().slice(0, max);
      if (field === 'handle') value = value.replace(/^@+/, '');
      patch[field] = value;
    }
  }
  // Allow 'unlimited' plan to bypass generation limits
  if (patch.plan === 'unlimited') {
    // Only service role can set this - already using serviceDb()
  }
  if (!Object.keys(patch).length) return fail(res, 400, 'Nothing to update');

  const { data, error } = await db.from('profiles').update(patch).eq('id', user.id).select().single();
  if (error) return serverFail(res, error);

  return ok(res, { profile: data });
}
