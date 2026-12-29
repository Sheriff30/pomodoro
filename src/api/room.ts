import type { Clock, Minutes, Phase } from '@/lib/timer';

import { asSomebody } from './supabase';

export type Person = { name: string; doing: string; isMe: boolean };
export type Room = {
  clock: Clock;
  minutes: Minutes;
  /** Goes up with every change, so that of two people who press at once one is heard, not both. */
  version: number;
  people: Person[];
  /** How far their clock, the server's, is ahead of this computer's. */
  offset: number;
};
type Answer = {
  phase: string;
  total: number;
  left: number;
  ends_at: number | null;
  rounds: number;
  pomodoro: number;
  short: number;
  long: number;
  version: number;
  now: number;
  people: { name: string; doing: string; is_me: boolean }[];
};

export const roomApi = {
  async open(minutes: Minutes): Promise<string> {
    const { data, error } = await (
      await asSomebody()
    ).rpc('open_room', { p_pomodoro: minutes.pomodoro, p_short: minutes.short, p_long: minutes.long });
    if (error) throw error;
    return data;
  },
  /** Says "still here", and hears how the room is. Null: there is no such room. */
  async visit(code: string, name: string, doing: string): Promise<Room | null> {
    const client = await asSomebody();
    const asked = Date.now();
    const { data, error } = await client.rpc('visit_room', { p_code: code, p_name: name, p_doing: doing });
    if (error) throw error;
    if (!data) return null;
    const { phase, total, left, ends_at, rounds, pomodoro, short, long, version, now, people } = data as Answer;
    return {
      clock: { phase: phase as Phase, total, left, endsAt: ends_at, rounds },
      minutes: { pomodoro, short, long },
      version,
      people: people.map(({ is_me, ...person }) => ({ ...person, isMe: is_me })),
      // The answer was written about half way through the wait for it.
      offset: now - (asked + Date.now()) / 2,
    };
  },
  async move(code: string, version: number, { phase, total, left, endsAt, rounds }: Clock): Promise<void> {
    const { error } = await (
      await asSomebody()
    ).rpc('move_room', {
      p_code: code,
      p_version: version,
      p_phase: phase,
      p_total: total,
      p_left: Math.round(left),
      p_runs: endsAt !== null,
      p_rounds: rounds,
    });
    if (error) throw error;
  },
  async leave(code: string): Promise<void> {
    const { error } = await (await asSomebody()).from('room_people').delete().eq('code', code);
    if (error) throw error;
  },
};
