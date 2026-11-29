import { serviceDb, getUser, requireMethod, ok, fail, parseBody } from './_supabase.js';
import { gradeAnswer } from './_grading.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['POST'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const { lessonId, questionId, selected, rows } = parseBody(req);
  if (!lessonId || !questionId) return fail(res, 400, 'Missing lessonId or questionId');

  const db = serviceDb();

  const { data: lesson, error: lessonError } = await db
    .from('lessons')
    .select('id, created_by')
    .eq('id', lessonId)
    .maybeSingle();

  if (lessonError) return fail(res, 500, lessonError.message);
  if (!lesson || (lesson.created_by && lesson.created_by !== user.id)) {
    return fail(res, 404, 'Lesson not found');
  }

  const { data: question, error } = await db
    .from('questions')
    .select('id, lesson_id, type, question, options, answer, accepted_answers, pairs, explanation')
    .eq('id', questionId)
    .eq('lesson_id', lessonId)
    .maybeSingle();

  if (error) return fail(res, 500, error.message);
  if (!question) return fail(res, 404, 'Question not found');

  const grade = gradeAnswer(question, { selected, rows });

  return ok(res, {
    feedback: {
      credit: grade.credit,
      isCorrect: grade.isCorrect,
      correct: grade.correct,
      explanation: question.explanation || '',
      rows: grade.rows,
    },
  });
}
