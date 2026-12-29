export const PHASES = ['pomodoro', 'short', 'long'] as const;
export type Phase = (typeof PHASES)[number];
export type Minutes = Record<Phase, number>;
/**
 * A running clock is only the moment it ends: nothing counts down, so a sleeping laptop or a tab in the back can't
 * make it slow. A paused one is what was left.
 */
export type Clock = {
  phase: Phase;
  /** Milliseconds, all of them. */
  total: number;
  left: number;
  endsAt: number | null;
  /** Pomodoros finished since the last long break. */
  rounds: number;
};

export const ROUNDS = 4;
export const MINUTES: Minutes = { pomodoro: 25, short: 5, long: 15 };

export const fresh = (phase: Phase, minutes: Minutes, rounds = 0): Clock => {
  const total = minutes[phase] * 60_000;
  return { phase, total, left: total, endsAt: null, rounds };
};
export const remaining = ({ endsAt, left }: Clock, now: number) => (endsAt === null ? left : Math.max(0, endsAt - now));
export const isOver = (clock: Clock, now: number) => remaining(clock, now) === 0;
export const started = (clock: Clock, now: number): Clock => ({ ...clock, endsAt: now + clock.left });
export const paused = (clock: Clock, now: number): Clock => ({ ...clock, left: remaining(clock, now), endsAt: null });

/** With the one that has just been finished, if it has. */
export const roundsDone = (clock: Clock, now: number) =>
  clock.rounds + (clock.phase === 'pomodoro' && isOver(clock, now) ? 1 : 0);
/** What the technique says comes next: a break, a long one after four, and then work again. */
export const phaseAfter = (clock: Clock, now: number): Phase => {
  if (clock.phase !== 'pomodoro') return 'pomodoro';
  return roundsDone(clock, now) >= ROUNDS ? 'long' : 'short';
};
/** To another phase, with the pomodoros so far. A set ends with its long break. */
export const moved = (clock: Clock, phase: Phase, minutes: Minutes, now: number): Clock => {
  const rounds = roundsDone(clock, now);
  const isNewSet = phase === 'pomodoro' && (rounds >= ROUNDS || (clock.phase === 'long' && isOver(clock, now)));
  return fresh(phase, minutes, isNewSet ? 0 : rounds);
};

/** Rounded up: 25:00 is on the clock for a whole second, and 00:00 only when it is over. */
export const digits = (left: number) => {
  const seconds = Math.ceil(left / 1000);
  return [Math.floor(seconds / 60), seconds % 60].map((part) => String(part).padStart(2, '0')).join(':');
};
