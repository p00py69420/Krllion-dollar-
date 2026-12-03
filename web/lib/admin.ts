import 'server-only';
import { getUser } from './supabase/server';

/** Server-side role check. Returns the signed-in admin, or null. RLS enforces the same rule in the database. */
export async function requireAdmin() {
  const { supabase, user } = await getUser();
  if (!user) return null;
  const { data } = await supabase.from('profiles').select('is_admin').eq('id', user.id).maybeSingle();
  return data?.is_admin ? { supabase, user } : null;
}
