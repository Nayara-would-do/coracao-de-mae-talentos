import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { live, SUPABASE_KEY, SUPABASE_URL } from './env';

export const sb: SupabaseClient = live
  ? createClient(SUPABASE_URL!, SUPABASE_KEY!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : (null as unknown as SupabaseClient);
