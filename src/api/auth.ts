import type { User as SupabaseUser } from '@supabase/supabase-js';

import { supabase } from './supabase';

export type User = { id: string; email: string; name: string; isGuest: boolean };
export type Credentials = { email: string; password: string };
export type NewAccount = Credentials & { name: string };

export const toUser = ({ id, email = '', user_metadata, is_anonymous: isGuest = false }: SupabaseUser): User => {
  const name: unknown = user_metadata.display_name;
  return { id, email, name: typeof name === 'string' ? name : '', isGuest };
};

const linkTo = (path: string) => `${window.location.origin}${path}`;

export const authApi = {
  async signIn(credentials: Credentials): Promise<User> {
    const { data, error } = await (await supabase()).auth.signInWithPassword(credentials);
    if (error) throw error;
    return toUser(data.user);
  },

  /** Null when the address has to be confirmed first: Supabase has sent the email. */
  async signUp({ name, email, password }: NewAccount): Promise<User | null> {
    const { auth } = await supabase();
    const { data: before } = await auth.getSession();
    // A guest keeps what they have: their account is the same one, with a name and an address.
    if (before.session?.user.is_anonymous) {
      const { data: kept, error: refused } = await auth.updateUser(
        { email, password, data: { display_name: name } },
        { emailRedirectTo: linkTo('/') },
      );
      if (refused) throw refused;
      return kept.user.is_anonymous || !kept.user.email ? null : toUser(kept.user);
    }
    const { data, error } = await auth.signUp({
      email,
      password,
      options: { data: { display_name: name }, emailRedirectTo: linkTo('/') },
    });
    if (error) throw error;
    return data.session ? toUser(data.session.user) : null;
  },

  /** Ends the session on this device. */
  async signOut(): Promise<void> {
    const { error } = await (await supabase()).auth.signOut({ scope: 'local' });
    if (error) throw error;
  },

  async requestPasswordReset(email: string): Promise<void> {
    const { error } = await (
      await supabase()
    ).auth.resetPasswordForEmail(email, { redirectTo: linkTo('/auth/reset-password') });
    if (error) throw error;
  },

  /** Sets a new password for whoever followed the link in the reset email. */
  async setPassword(password: string): Promise<User> {
    const { data, error } = await (await supabase()).auth.updateUser({ password });
    if (error) throw error;
    return toUser(data.user);
  },

  /** Who is signed in now, and every change after that, in this tab or another. */
  async watch(onChange: (user: User | null) => void): Promise<void> {
    const { auth } = await supabase();
    await new Promise<void>((resolve) => {
      auth.onAuthStateChange((_event, session) => {
        onChange(session && toUser(session.user));
        resolve();
      });
    });
  },
};
