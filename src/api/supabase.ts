import type { SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '@/types/database.types';

/** The Supabase project is shared by several apps, each in a schema of its own. */
const SCHEMA = 'pomodoro';

let client: Promise<SupabaseClient<Database, typeof SCHEMA>> | undefined;

/** Loaded when it is first needed: a visitor reading the public pages never downloads it. */
export const supabase = () =>
  (client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient<Database, typeof SCHEMA>(
      import.meta.env.VITE_SUPABASE_URL,
      import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
      {
        db: { schema: SCHEMA },
      },
    ),
  ));

let entering: Promise<void> | undefined;
const enter = async () => {
  const { auth } = await supabase();
  const { data } = await auth.getSession();
  if (data.session) return;
  const { error } = await auth.signInAnonymously();
  if (error) throw error;
};
/**
 * The database, as somebody. A visitor becomes a guest on the spot, and keeps everything if they sign up later.
 * Several questions at once share one way in, so they never make several guests.
 */
export const asSomebody = async () => {
  await (entering ??= enter().finally(() => {
    entering = undefined;
  }));
  return supabase();
};
