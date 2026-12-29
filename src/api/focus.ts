import type { Language } from '@/app/i18n';
import type { Session, Task } from '@/lib/report';
import type { Settings } from '@/lib/settings';

import { asSomebody } from './supabase';

export type Focus = { tasks: Task[]; sessions: Session[]; settings: Settings };
const WEEKS = 12;

export const focusApi = {
  /** Everything there is to show. A guest finds some weeks of somebody's work, so that there is something to see. */
  async read(language: Language): Promise<Focus> {
    const client = await asSomebody();
    const { error: refused } = await client.rpc('start', { p_lang: language });
    if (refused) throw refused;
    const since = new Date(Date.now() - WEEKS * 7 * 86_400_000).toISOString();
    const [tasks, sessions, settings] = await Promise.all([
      client.from('tasks').select('id, title, estimate, done_at').order('created_at'),
      client
        .from('sessions')
        .select('ended_at, minutes, task_id')
        .gte('ended_at', since)
        .order('ended_at', { ascending: false }),
      client.from('settings').select('pomodoro, short, long, font, color, auto, sound').single(),
    ]);
    if (tasks.error) throw tasks.error;
    if (sessions.error) throw sessions.error;
    if (settings.error) throw settings.error;
    const { pomodoro, short, long, font, color, auto, sound } = settings.data;
    return {
      tasks: tasks.data.map(({ done_at, ...task }) => ({ ...task, isDone: done_at !== null })),
      sessions: sessions.data.map(({ ended_at, minutes, task_id }) => ({
        at: Date.parse(ended_at),
        minutes,
        task: task_id,
      })),
      settings: {
        minutes: { pomodoro, short, long },
        font: font,
        color: color,
        auto,
        sound,
      },
    };
  },
  async addTask({ id, title, estimate }: Task): Promise<void> {
    const { error } = await (await asSomebody()).from('tasks').insert({ id, title, estimate });
    if (error) throw error;
  },
  async changeTask({ id, title, estimate, isDone }: Task): Promise<void> {
    const { error } = await (
      await asSomebody()
    )
      .from('tasks')
      .update({ title, estimate, done_at: isDone ? new Date().toISOString() : null })
      .eq('id', id);
    if (error) throw error;
  },
  async removeTask({ id }: Task): Promise<void> {
    const { error } = await (await asSomebody()).from('tasks').delete().eq('id', id);
    if (error) throw error;
  },
  /** Two tabs may both see it end: the moment it did is its key, so it is kept once. */
  async log({ at, minutes, task }: Session): Promise<void> {
    const { error } = await (
      await asSomebody()
    )
      .from('sessions')
      .upsert(
        { ended_at: new Date(at).toISOString(), minutes, task_id: task },
        { onConflict: 'user_id,ended_at', ignoreDuplicates: true },
      );
    if (error) throw error;
  },
  async saveSettings({ minutes, ...rest }: Settings): Promise<void> {
    const client = await asSomebody();
    const { data } = await client.auth.getSession();
    const { error } = await client
      .from('settings')
      .update({ ...minutes, ...rest })
      .eq('user_id', data.session?.user.id ?? '');
    if (error) throw error;
  },
};
