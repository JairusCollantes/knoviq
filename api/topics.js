import { serviceDb, getUser, requireMethod, ok, serverFail } from './_supabase.js';

export default async function handler(req, res) {
  if (!requireMethod(req, res, ['GET'])) return;

  const user = await getUser(req);

  let query = serviceDb().from('topics').select('id, name, color, icon').order('name');
  // Generated topics are private to their owner.
  query = user ? query.or(`owner_id.is.null,owner_id.eq.${user.id}`) : query.is('owner_id', null);

  const { data, error } = await query;
  if (error) return serverFail(res, error);

  return ok(res, { topics: data });
}
