import { serviceDb, getUser, requireMethod, ok, fail, serverFail } from './_supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['DELETE'])) return;

  const user = await getUser(req);
  if (!user) return fail(res, 401, 'Sign in required');

  const db = serviceDb();

  // Remove content the user created. The auth.users delete below cascades to
  // profiles, attempts, and generation_jobs.
  const { error: lessonsError } = await db.from('lessons').delete().eq('created_by', user.id);
  if (lessonsError) return serverFail(res, lessonsError);

  const { error: topicsError } = await db.from('topics').delete().eq('owner_id', user.id);
  if (topicsError) return serverFail(res, topicsError);

  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) return serverFail(res, error);

  return ok(res, { deleted: true });
}
