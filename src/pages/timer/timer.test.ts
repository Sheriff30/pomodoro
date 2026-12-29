import { fireEvent, screen, waitFor } from '@testing-library/vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Focus } from '@/api/focus';
import type { Room } from '@/api/room';
import { queryClient } from '@/app/query';
import { SETTINGS } from '@/lib/settings';
import { fresh, MINUTES } from '@/lib/timer';
import { renderApp } from '@/testing/renderApp';

vi.mock('@/api/auth', () => ({ authApi: { watch: async (onChange: (user: null) => void) => onChange(null) } }));
const api = vi.hoisted(() => ({
  read: vi.fn(),
  addTask: vi.fn(),
  changeTask: vi.fn(),
  removeTask: vi.fn(),
  log: vi.fn(),
  saveSettings: vi.fn(),
}));
const rooms = vi.hoisted(() => ({ open: vi.fn(), visit: vi.fn(), move: vi.fn(), leave: vi.fn() }));
vi.mock('@/api/focus', () => ({ focusApi: api }));
vi.mock('@/api/room', () => ({ roomApi: rooms }));

const focus: Focus = {
  tasks: [{ id: 't1', title: 'Write the report', estimate: 3, isDone: false }],
  sessions: [],
  settings: SETTINGS,
};
const press = async (name: string | RegExp) => fireEvent.click(await screen.findByRole('button', { name }));
const clock = () => screen.getByRole('timer', { hidden: true }).textContent;
const NOW = new Date(2026, 5, 10, 9).getTime();

beforeEach(() => {
  queryClient.clear();
  localStorage.clear();
  vi.clearAllMocks();
  vi.useFakeTimers({ now: NOW, toFake: ['Date', 'setInterval', 'clearInterval'] });
  for (const call of [...Object.values(api), ...Object.values(rooms)]) call.mockResolvedValue(undefined);
  api.read.mockResolvedValue(focus);
});
afterEach(() => vi.useRealTimers());
const pass = (minutes: number) => vi.advanceTimersByTimeAsync(minutes * 60_000);

describe('the clock', () => {
  it('runs, pauses, and goes on from there', async () => {
    await renderApp('/');
    expect(clock()).toBe('25:00');
    await press(/start/);
    await pass(5);
    expect(clock()).toBe('20:00');
    expect(document.title).toContain('20:00');
    await press(/pause/);
    await pass(5);
    expect(clock()).toBe('20:00');
  });
  it('keeps the pomodoro with its task when it is over, once, and offers the break', async () => {
    await renderApp('/');
    await fireEvent.click(await screen.findByRole('button', { name: /^Write the report/ }));
    await press(/start$/);
    await pass(25.1);
    expect(clock()).toBe('00:00');
    expect(screen.getByRole('button', { name: /restart/ })).toBeTruthy();
    await waitFor(() =>
      expect(api.log.mock.calls.map(([session]) => session)).toEqual([
        { at: NOW + 25 * 60_000, minutes: 25, task: 't1' },
      ]),
    );
    await press('Start the short break');
    expect(clock()).toBe('05:00');
    expect(screen.getByRole('img', { name: '1 of 4 pomodoros done' })).toBeTruthy();
    await pass(6);
    expect(api.log).toHaveBeenCalledTimes(1);
  });
  it('is still right after the page was closed', async () => {
    localStorage.setItem('pomodoro.clock', JSON.stringify({ ...fresh('pomodoro', MINUTES), endsAt: NOW - 3_600_000 }));
    await renderApp('/');
    expect(clock()).toBe('00:00');
    await waitFor(() => expect(api.log).toHaveBeenCalledTimes(1));
  });
});

describe('settings', () => {
  it('change nothing until applied, and refuse an impossible length', async () => {
    await renderApp('/');
    await press('Settings');
    await fireEvent.update(await screen.findByLabelText('pomodoro'), '0');
    await press('Apply');
    expect(screen.getByRole('alert').textContent).toContain('1 to 90');
    await fireEvent.update(screen.getByLabelText('pomodoro'), '50');
    await fireEvent.click(screen.getByRole('radio', { name: 'Cyan' }));
    expect(clock()).toBe('25:00');
    await press('Apply');
    expect(clock()).toBe('50:00');
    await waitFor(() =>
      expect(api.saveSettings.mock.calls[0]?.[0]).toMatchObject({ color: 'cyan', minutes: { pomodoro: 50, short: 5 } }),
    );
  });
});

describe('tasks', () => {
  it('are added, and finished', async () => {
    await renderApp('/');
    await screen.findByText('Write the report');
    await fireEvent.update(screen.getByRole('textbox', { name: 'What are you working on?' }), ' Read ');
    await press('One more');
    await press('Add');
    await waitFor(() => expect(api.addTask.mock.calls[0]?.[0]).toMatchObject({ title: 'Read', estimate: 2 }));
    await press('Finish “Write the report”');
    await waitFor(() => expect(api.changeTask.mock.calls[0]?.[0]).toMatchObject({ id: 't1', isDone: true }));
  });
});

describe('a room', () => {
  const room: Room = {
    clock: { ...fresh('short', MINUTES), endsAt: NOW + 61_000 },
    minutes: MINUTES,
    version: 7,
    offset: 1000,
    people: [
      { name: 'Omar', doing: 'Reading', isMe: true },
      { name: 'Karim', doing: '', isMe: false },
    ],
  };
  it('goes by the room’s clock, not this computer’s', async () => {
    rooms.visit.mockResolvedValue(room);
    await renderApp('/r/abc234');
    await fireEvent.update(await screen.findByRole('textbox', { name: 'Your name' }), 'Omar');
    await press('Go in');
    expect(await screen.findByText('Karim')).toBeTruthy();
    expect(rooms.visit).toHaveBeenCalledWith('ABC234', 'Omar', '');
    expect(clock()).toBe('01:00');
    await press(/pause/);
    await waitFor(() => expect(rooms.move.mock.calls[0]?.slice(0, 2)).toEqual(['ABC234', 7]));
  });
  it('says when there is none', async () => {
    localStorage.setItem('pomodoro.name', 'Omar');
    rooms.visit.mockResolvedValue(null);
    await renderApp('/r/NOPE22');
    expect(await screen.findByText(/There is no room with this code/)).toBeTruthy();
  });
});

describe('the report', () => {
  it('adds up the week', async () => {
    api.read.mockResolvedValue({
      ...focus,
      sessions: [0, 1, 7].map((day) => ({ at: NOW - day * 86_400_000, minutes: 50, task: 't1' })),
    });
    await renderApp('/report');
    expect((await screen.findAllByText('1 h 40 min')).length).toBeGreaterThan(0);
    expect(screen.getByText('50 min more than the week before, by this day.')).toBeTruthy();
    await press('The week before');
    expect(screen.getByRole('heading', { name: '1 June – 7 June' })).toBeTruthy();
  });
});
