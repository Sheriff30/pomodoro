import { describe, expect, it } from 'vitest';

import { bestHours, byHour, byTask, dayOf, minutesOf, overPlan, type Session, streakOf, weekOf } from './report';

const NOW = new Date(2026, 5, 10, 15);
const session = (daysAgo: number, hour: number, minute = 0, task: string | null = 'a', minutes = 25): Session => ({
  at: new Date(2026, 5, 10 - daysAgo, hour, minute).getTime(),
  minutes,
  task,
});

describe('weeks', () => {
  it('begin where the reader’s week does', () => {
    expect(weekOf(NOW, 0, 1)).toEqual([
      '2026-06-08',
      '2026-06-09',
      '2026-06-10',
      '2026-06-11',
      '2026-06-12',
      '2026-06-13',
      '2026-06-14',
    ]);
    expect(weekOf(NOW, 0, 6)[0]).toBe('2026-06-06');
    expect(weekOf(NOW, 2, 1)[6]).toBe('2026-05-31');
  });
  it('keep a late evening on its own day', () => expect(dayOf(new Date(2026, 0, 1, 23, 59))).toBe('2026-01-01'));
});

describe('where it went', () => {
  it('is added up by task, the most first', () => {
    const all = [session(0, 9), session(0, 10, 0, 'b'), session(0, 11, 0, 'b'), session(1, 9, 0, null)];
    expect(byTask(all)).toEqual([
      { task: 'b', minutes: 50, count: 2 },
      { task: 'a', minutes: 25, count: 1 },
      { task: null, minutes: 25, count: 1 },
    ]);
    expect(minutesOf(all)).toBe(100);
  });
  it('splits one that crosses the hour', () => {
    const hours = byHour([session(0, 10, 15)]);
    expect([hours[9], hours[10]]).toEqual([10, 15]);
  });
  it('finds the best hours, but not from a day or two', () => {
    const morning = Array.from({ length: 14 }, (_, day) => session(day, 10));
    expect(bestHours(byHour(morning))).toBe(7);
    expect(bestHours(byHour(morning.slice(0, 5)))).toBeNull();
  });
});

describe('habits', () => {
  it('counts days in a row, and today can’t break it yet', () => {
    expect(streakOf([session(1, 9), session(2, 9), session(4, 9)], NOW)).toBe(2);
    expect(streakOf([session(0, 9), session(1, 9)], NOW)).toBe(2);
    expect(streakOf([session(2, 9)], NOW)).toBe(0);
  });
  it('compares plans with what they took', () => {
    const task = (id: string, estimate: number, isDone = true) => ({ id, title: id, estimate, isDone });
    const sessions = [...'aabbcc'].map((id, index) => session(index, 9, 0, id));
    expect(overPlan([task('a', 1), task('b', 2), task('c', 1), task('d', 9, false)], sessions)).toBe(1.5);
    expect(overPlan([task('a', 1), task('b', 2)], sessions)).toBeNull();
  });
});
