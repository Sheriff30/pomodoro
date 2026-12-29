export type Session = { at: number; minutes: number; task: string | null };
export type Task = { id: string; title: string; estimate: number; isDone: boolean };

/** Days are the reader's own, by the calendar on their wall. */
export const dayOf = (at: number | Date) => {
  const date = new Date(at);
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, '0'))
    .join('-');
};
const shifted = (from: Date, days: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, 12);
/** The seven days of a week, `back` weeks before this one. `first` is the day a week begins with: 1 is Monday, 6 Saturday. */
export const weekOf = (now: Date, back: number, first: number) => {
  const into = (now.getDay() - first + 7) % 7;
  return Array.from({ length: 7 }, (_, index) => dayOf(shifted(now, index - into - back * 7)));
};
export const minutesOf = (sessions: Session[]) => sessions.reduce((sum, { minutes }) => sum + minutes, 0);
export const inDays = (sessions: Session[], days: string[]) => sessions.filter(({ at }) => days.includes(dayOf(at)));

export type Share = { task: string | null; minutes: number; count: number };
/** Where the time went, the most first. */
export const byTask = (sessions: Session[]): Share[] => {
  const shares = new Map<string | null, Share>();
  for (const { task, minutes } of sessions) {
    const share = shares.get(task) ?? { task, minutes: 0, count: 0 };
    shares.set(task, { task, minutes: share.minutes + minutes, count: share.count + 1 });
  }
  return [...shares.values()].toSorted((a, b) => b.minutes - a.minutes);
};
/** Minutes by the hour they were spent in. One that began at 9:50 and ended at 10:15 has a part in both. */
export const byHour = (sessions: Session[]) => {
  const hours = Array.from({ length: 24 }, () => 0);
  for (const { at, minutes } of sessions)
    for (let minute = 0; minute < minutes; minute++) {
      const hour = new Date(at - (minute + 0.5) * 60_000).getHours();
      hours[hour] = (hours[hour] ?? 0) + 1;
    }
  return hours;
};
/** The three hours in a row that hold the most, once there is enough to say so. */
export const bestHours = (hours: number[]): number | null => {
  if (hours.reduce((sum, each) => sum + each, 0) < 300) return null;
  const sums = hours.map((_, hour) => [0, 1, 2].reduce((sum, step) => sum + (hours[(hour + step) % 24] ?? 0), 0));
  return sums.indexOf(Math.max(...sums));
};
/** Days in a row up to today. Today isn't over, so it can't break it. */
export const streakOf = (sessions: Session[], now: Date) => {
  const days = new Set(sessions.map(({ at }) => dayOf(at)));
  let streak = days.has(dayOf(now)) ? 1 : 0;
  for (let back = 1; days.has(dayOf(shifted(now, -back))); back++) streak++;
  return streak;
};
/** How many times over the plan finished tasks went, once there are three to go by. */
export const overPlan = (tasks: Task[], sessions: Session[]): number | null => {
  const counts = new Map(byTask(sessions).map(({ task, count }) => [task, count]));
  const done = tasks.filter(({ id, isDone }) => isDone && counts.has(id));
  if (done.length < 3) return null;
  const planned = done.reduce((sum, { estimate }) => sum + estimate, 0);
  return done.reduce((sum, { id }) => sum + (counts.get(id) ?? 0), 0) / planned;
};
