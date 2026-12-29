import { type Minutes, MINUTES } from './timer';

export const FONTS = ['sans', 'serif', 'mono'] as const;
export const COLORS = ['red', 'cyan', 'purple'] as const;
export type Settings = {
  minutes: Minutes;
  font: (typeof FONTS)[number];
  color: (typeof COLORS)[number];
  /** The next one starts by itself. */
  auto: boolean;
  sound: boolean;
};
export const SETTINGS: Settings = { minutes: MINUTES, font: 'sans', color: 'red', auto: false, sound: true };
export const MOST_MINUTES = 90;
/** What was typed, or null if it is no length for a pomodoro. */
export const minutesFrom = (typed: string | number) => {
  const minutes = Number(typed);
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= MOST_MINUTES ? minutes : null;
};
