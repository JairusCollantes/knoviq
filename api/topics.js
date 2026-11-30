import { serviceDb, requireMethod, ok, serverFail } from './_supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const { data, error } = await serviceDb()
    .from('topics')
    .select('id, name, color, icon')
    .order('name');

  if (error) return serverFail(res, error);

  return ok(res, { topics: data });
}
