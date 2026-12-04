import { serviceDb, getUser, requireMethod, ok, fail, serverFail, parseBody } from './_supabase.js';
import { consumeRateLimit, tooMany } from './_rateLimit.js';
import { gradeAnswer, answerRecord } from './_grading.js';

function attemptSummary(attempt) {
  const lesson = attempt.lessons || {};
  const topic = lesson.topics || {};
  return {
    id: attempt.id,
    lessonId: attempt.lesson_id,
    lessonTitle: lesson.title || '',
    topicName: topic.name || '',
    topicColor: topic.color || '#5f9de8',
    topicIcon: topic.icon || 'BookOpen',
    difficulty: lesson.difficulty || '',
    scorePct: attempt.score_pct,
    correctCount: attempt.correct_count,
    total: attempt.total,
    createdAt: attempt.created_at,
  };
}

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET', 'POST'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const db = serviceDb();

  if (req.method === 'GET') {
    const limit = Math.min(Math.max(Number(req.query?.limit) || 20, 1), 100);
    const { data, error } = await db
      .from('attempts')
      .select('id, lesson_id, score_pct, correct_count, total, created_at, lessons (title, difficulty, topics (name, color, icon))')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) return serverFail(res, error);
    return ok(res, { attempts: (data || []).map(attemptSummary) });
  }

  if (!(await consumeRateLimit(db, 'attempts', user.id, 20, 60))) {
    return tooMany(res, 60, 'Too many quiz submissions. Slow down and try again.');
  }

  const body = parseBody(req);
  const lessonId = body.lessonId;
  const submissions = Array.isArray(body.answers) ? body.answers : [];
  if (!lessonId) return fail(res, 400, 'Missing lessonId');

  const { data: lesson, error: lessonError } = await db
    .from('lessons')
    .select('id, title, difficulty, created_by, topics (id, name, color, icon)')
    .eq('id', lessonId)
    .maybeSingle();

  if (lessonError) return serverFail(res, lessonError);
  if (!lesson || (lesson.created_by && lesson.created_by !== user.id)) {
    return fail(res, 404, 'Lesson not found');
  }

  const { data: questions, error: questionError } = await db
    .from('questions')
    .select('id, type, question, options, answer, accepted_answers, pairs, explanation')
    .eq('lesson_id', lessonId)
    .order('created_at');

  if (questionError) return serverFail(res, questionError);
  if (!questions?.length) return fail(res, 400, 'Lesson has no questions');

  const byQuestionId = new Map(submissions.map((submission) => [submission?.questionId, submission]));
  const records = questions.map((question) =>
    answerRecord(question, gradeAnswer(question, byQuestionId.get(question.id) || {}))
  );

  const total = records.length;
  const correctCount = records.filter((record) => record.credit === 1).length;
  const totalCredit = records.reduce((sum, record) => sum + record.credit, 0);
  const scorePct = total ? Math.round((totalCredit / total) * 100) : 0;

  const { data: attempt, error } = await db
    .from('attempts')
    .insert({
      user_id: user.id,
      lesson_id: lessonId,
      answers: records,
      score_pct: scorePct,
      correct_count: correctCount,
      total,
    })
    .select('id, lesson_id, score_pct, correct_count, total, created_at')
    .single();

  if (error) return serverFail(res, error);

  return ok(res, {
    attempt: {
      ...attemptSummary({ ...attempt, lessons: lesson }),
      answers: records,
      scorePct,
    },
  });
}
