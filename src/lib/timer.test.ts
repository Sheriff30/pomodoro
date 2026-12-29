import { describe, expect, it } from 'vitest';

import {
  type Clock,
  digits,
  fresh,
  isOver,
  MINUTES,
  moved,
  paused,
  phaseAfter,
  remaining,
  roundsDone,
  started,
} from './timer';

const T = 1_000_000;
const MIN = 60_000;
const over = (clock: Clock): Clock => ({ ...clock, endsAt: T });

describe('the clock', () => {
  it('knows what is left from when it ends, however long nobody looked', () => {
    const clock = started(fresh('pomodoro', MINUTES), T);
    expect(remaining(clock, T + 10 * MIN)).toBe(15 * MIN);
    expect(isOver(clock, T + 25 * MIN)).toBe(true);
    expect(remaining(clock, T + 999 * MIN)).toBe(0);
  });
  it('keeps what was left through a pause', () => {
    const stopped = paused(started(fresh('short', MINUTES), T), T + MIN);
    expect(remaining(stopped, T + 50 * MIN)).toBe(4 * MIN);
    expect(started(stopped, T + 50 * MIN).endsAt).toBe(T + 54 * MIN);
  });
  it('reads as a clock does', () => {
    expect([25 * MIN, 25 * MIN - 1, 24 * MIN + 59_000, 900, 0, 90 * MIN].map(digits)).toEqual([
      '25:00',
      '25:00',
      '24:59',
      '00:01',
      '00:00',
      '90:00',
    ]);
  });
});

describe('the rounds', () => {
  it('goes through four pomodoros to a long break, and begins again', () => {
    let clock = fresh('pomodoro', MINUTES);
    const seen: string[] = [];
    for (let step = 0; step < 9; step++) {
      seen.push(clock.phase);
      clock = moved(over(clock), phaseAfter(over(clock), T), MINUTES, T);
    }
    expect(seen).toEqual([
      'pomodoro',
      'short',
      'pomodoro',
      'short',
      'pomodoro',
      'short',
      'pomodoro',
      'long',
      'pomodoro',
    ]);
    expect(clock.rounds).toBe(1);
  });
  it('doesn’t count one that was left half way', () => {
    const clock = started(fresh('pomodoro', MINUTES, 2), T);
    expect(moved(clock, 'short', MINUTES, T + MIN).rounds).toBe(2);
    expect(roundsDone(over(clock), T)).toBe(3);
  });
  it('starts a new set when the long break is skipped', () => {
    expect(moved(over(fresh('pomodoro', MINUTES, 3)), 'pomodoro', MINUTES, T).rounds).toBe(0);
  });
});
