import { useEventListener, useIntervalFn, useLocalStorage } from '@vueuse/core';
import { computed, inject, type InjectionKey, onScopeDispose, provide, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { useRoom } from '@/composables/useRoom';
import { useWork } from '@/composables/useWork';
import { allowSound, chime } from '@/lib/chime';
import { type Settings, SETTINGS } from '@/lib/settings';
import {
  type Clock,
  digits,
  fresh,
  isOver,
  moved,
  paused,
  type Phase,
  phaseAfter,
  remaining,
  roundsDone,
  started,
} from '@/lib/timer';

/** Later than this, it is no news: the laptop slept, or somebody came into a room where it was over. */
const FRESH_NEWS = 60_000;

const createFocus = () => {
  const { t } = useI18n();
  const work = useWork();
  // Kept here too, so that the screen has its colour, its letters and its clock before the network answers.
  const settings = useLocalStorage<Settings>('pomodoro.settings', SETTINGS, { mergeDefaults: true });
  watch(work.saved, (saved) => {
    if (saved) settings.value = saved;
  });
  const own = useLocalStorage<Clock>('pomodoro.clock', fresh('pomodoro', settings.value.minutes));
  const together = useRoom(() => work.current.value?.title ?? '');
  const { room, code } = together;

  const now = ref(Date.now());
  const look = () => {
    now.value = Date.now();
  };
  useIntervalFn(look, 250);
  useEventListener(document, 'visibilitychange', look);
  const time = computed(() => now.value + (room.value?.offset ?? 0));
  const clock = computed(() => room.value?.clock ?? own.value);
  const minutes = computed(() => room.value?.minutes ?? settings.value.minutes);
  const left = computed(() => remaining(clock.value, time.value));
  const isDone = computed(() => isOver(clock.value, time.value));
  const isRunning = computed(() => clock.value.endsAt !== null && !isDone.value);
  const next = computed(() => phaseAfter(clock.value, time.value));

  const set = (clockNow: Clock) => {
    look();
    if (code.value) together.move(clockNow);
    else own.value = clockNow;
  };
  const go = (phase: Phase, isStarted: boolean) => {
    if (isStarted) allowSound();
    const clockNow = moved(clock.value, phase, minutes.value, time.value);
    set(isStarted ? started(clockNow, time.value) : clockNow);
  };
  const toggle = () => {
    look();
    allowSound();
    if (isDone.value) go(clock.value.phase, true);
    else set(isRunning.value ? paused(clock.value, time.value) : started(clock.value, time.value));
  };

  // ---------------------------------------------------------------- the end of one
  const logged = useLocalStorage('pomodoro.logged', 0);
  const hasAlerts = useLocalStorage('pomodoro.alerts', false);
  const tell = (phase: Phase) => {
    if (settings.value.sound) chime(phase === 'pomodoro');
    if (hasAlerts.value && document.hidden && 'Notification' in window && Notification.permission === 'granted')
      new Notification(t(`over.${phase}`), { body: t(`start.${next.value}`), icon: '/favicon.svg', tag: 'pomodoro' });
  };
  watch(
    () => (isDone.value ? clock.value.endsAt : null),
    (endsAt) => {
      if (endsAt === null || endsAt === logged.value) return;
      logged.value = endsAt;
      const { phase, total } = clock.value;
      const isNews = time.value - endsAt < FRESH_NEWS;
      if (phase === 'pomodoro' && (isNews || !code.value))
        work.log({ at: endsAt, minutes: Math.round(total / 60_000), task: work.current.value?.id ?? null });
      if (!isNews) return;
      tell(phase);
      if (settings.value.auto) go(next.value, true);
    },
    { immediate: true },
  );
  if (typeof Worker !== 'undefined') {
    const alarm = new Worker(new URL('../lib/alarm.worker.ts', import.meta.url), { type: 'module' });
    alarm.onmessage = look;
    watch(
      () => clock.value.endsAt,
      (endsAt) => alarm.postMessage(endsAt === null ? null : Math.max(0, endsAt - time.value)),
      { immediate: true },
    );
    onScopeDispose(() => alarm.terminate());
  }

  const applySettings = (chosen: Settings) => {
    settings.value = chosen;
    work.saveSettings(chosen);
    // One that has begun keeps its length. One that hasn't gets the new one.
    if (!code.value && own.value.endsAt === null && own.value.left === own.value.total)
      own.value = fresh(own.value.phase, chosen.minutes, own.value.rounds);
  };
  const setAlerts = async (isOn: boolean) => {
    hasAlerts.value = isOn && (await Notification.requestPermission()) === 'granted';
    return hasAlerts.value === isOn;
  };

  return {
    ...work,
    settings,
    applySettings,
    hasAlerts,
    setAlerts,
    together,
    clock,
    left,
    face: computed(() => digits(left.value)),
    isDone,
    isRunning,
    next,
    rounds: computed(() => roundsDone(clock.value, time.value)),
    toggle,
    go,
  };
};

const FOCUS: InjectionKey<ReturnType<typeof createFocus>> = Symbol('focus');
/** One clock for the whole app: it goes on under every page. */
export const provideFocus = () => {
  const focus = createFocus();
  provide(FOCUS, focus);
  return focus;
};
export const useFocus = () => {
  const focus = inject(FOCUS);
  if (!focus) throw new Error('useFocus is for what is inside SiteLayout');
  return focus;
};
