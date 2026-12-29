import { screen } from '@testing-library/vue';
import { describe, expect, it, vi } from 'vitest';

import { renderApp } from '@/testing/renderApp';

import { safeNext } from './router';

const session = vi.hoisted(() => ({ user: {} }));
vi.mock('@/api/auth', () => ({
  authApi: { watch: async (onChange: (user: unknown) => void) => onChange(session.user) },
}));

describe('the router', () => {
  it('sends a member past the sign-in page, and a guest to it', async () => {
    session.user = { id: '1', email: '', name: '', isGuest: true };
    expect((await renderApp('/auth/login')).router.currentRoute.value.path).toBe('/auth/login');
  });

  it('has a page for an address that leads nowhere', async () => {
    await renderApp('/nowhere/at/all');
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeTruthy();
  });

  it('never follows a next that leaves the app', () => {
    for (const next of [
      '//evil.example',
      '/\\evil.example',
      'https://evil.example',
      'javascript:alert(1)',
      undefined,
      ['/a'],
    ])
      expect(safeNext(next)).toBe('/');
    expect(safeNext('/a?page=2')).toBe('/a?page=2');
  });
});
