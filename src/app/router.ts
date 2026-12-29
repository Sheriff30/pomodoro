import { createRouter, createWebHistory, type RouteRecordRaw, type RouterHistory } from 'vue-router';

import { useSessionStore } from '@/stores/session';

declare module 'vue-router' {
  // eslint-disable-next-line @typescript-eslint/consistent-type-definitions
  interface RouteMeta {
    /** `guest`: only for who has no account yet. Left out: everyone. */
    access?: 'guest';
  }
}

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: () => import('@/layouts/SiteLayout.vue'),
    children: [
      { path: '', name: 'home', component: () => import('@/pages/timer/TimerPage.vue') },
      { path: 'r/:code', name: 'room', props: true, component: () => import('@/pages/timer/TimerPage.vue') },
      { path: 'report', name: 'report', component: () => import('@/pages/report/ReportPage.vue') },
    ],
  },
  {
    path: '/auth',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: 'login',
        name: 'login',
        meta: { access: 'guest' },
        component: () => import('@/pages/auth/LoginPage.vue'),
      },
      {
        path: 'sign-up',
        name: 'sign-up',
        meta: { access: 'guest' },
        component: () => import('@/pages/auth/SignUpPage.vue'),
      },
      {
        path: 'forgot-password',
        name: 'forgot-password',
        component: () => import('@/pages/auth/ForgotPasswordPage.vue'),
      },
      // The reset email's link signs the person in, so this page is not for guests only.
      { path: 'reset-password', name: 'reset-password', component: () => import('@/pages/auth/ResetPasswordPage.vue') },
    ],
  },
  { path: '/:path(.*)*', name: 'not-found', component: () => import('@/pages/NotFoundPage.vue') },
];

/** A page of this app, never another site: `//evil.example` and `https://…` go home instead. */
export const safeNext = (next: unknown) => (typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/');

export function createAppRouter(history: RouterHistory = createWebHistory()) {
  const router = createRouter({
    history,
    routes,
    scrollBehavior: (to, _from, saved) => saved ?? (to.hash ? { el: to.hash } : { top: 0 }),
  });

  // For showing the right page only. What a person may read or change is Row Level Security's decision.
  router.beforeEach(async (to) => {
    const { access } = to.meta;
    if (!access) return;
    const session = useSessionStore();
    await session.ready();
    if (session.user && !session.user.isGuest) return safeNext(to.query.next);
  });

  return router;
}
