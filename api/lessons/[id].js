import { serviceDb, getUser, requireMethod, ok, fail, serverFail } from '../_supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET', 'DELETE'])) return;

  const id = req.query?.id;
  if (!id) return fail(res, 400, 'Missing lesson id');

  const db = serviceDb();
  const user = await getUser(req);

  if (req.method === 'DELETE') {
    if (!user) return fail(res, 401, 'Sign in required');
    const { data: lesson, error: fetchError } = await db
      .from('lessons')
      .select('id, topic_id, created_by')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) return serverFail(res, fetchError);
    if (!lesson || (lesson.created_by && lesson.created_by !== user.id)) {
      return fail(res, 404, 'Lesson not found');
    }

    const { error: deleteError } = await db.from('lessons').delete().eq('id', id);
    if (deleteError) return serverFail(res, deleteError);

    const { count } = await db.from('lessons').select('id', { count: 'exact', head: true }).eq('topic_id', lesson.topic_id);
    if (count === 0) {
      await db.from('topics').delete().eq('id', lesson.topic_id).eq('owner_id', user.id);
    }

    return ok(res, { deleted: true });
  }

  const { data: lesson, error } = await db
    .from('lessons')
    .select('id, topic_id, title, difficulty, introduction, concepts, created_by, topics (id, name, color, icon)')
    .eq('id', id)
    .maybeSingle();

  if (error) return serverFail(res, error);
  if (!lesson || (lesson.created_by && lesson.created_by !== user?.id)) {
    return fail(res, 404, 'Lesson not found');
  }

  // Answer columns (answer, accepted_answers, explanation) are deliberately not selected.
  const { data: questions, error: questionError } = await db
    .from('questions')
    .select('id, type, question, options, pairs, metadata')
    .eq('lesson_id', id)
    .order('created_at');

  if (questionError) return serverFail(res, questionError);

  return ok(res, {
    lesson: {
      id: lesson.id,
      topicId: lesson.topic_id,
      title: lesson.title,
      difficulty: lesson.difficulty,
      introduction: lesson.introduction,
      concepts: lesson.concepts,
    },
    topic: lesson.topics,
    questions: questions || [],
  });
}
