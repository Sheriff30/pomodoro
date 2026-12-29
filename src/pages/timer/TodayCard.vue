<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import { useDuration } from '@/composables/useDuration';
import { useFocus } from '@/composables/useFocus';
import { byTask, dayOf, inDays, minutesOf, streakOf } from '@/lib/report';

const { t } = useI18n();
const { say } = useDuration();
const { tasks, sessions, settings, isPending } = useFocus();
const today = computed(() => inDays(sessions.value, [dayOf(new Date())]));
const streak = computed(() => streakOf(sessions.value, new Date()));
/** When the work that is planned would be over: the pomodoros still to do, with a short break after each. */
const finish = computed(() => {
  const spent = new Map(byTask(sessions.value).map(({ task, count }) => [task, count]));
  const left = tasks.value.reduce(
    (sum, { id, estimate, isDone }) => sum + (isDone ? 0 : Math.max(0, estimate - (spent.get(id) ?? 0))),
    0,
  );
  return { left, minutes: left * (settings.value.minutes.pomodoro + settings.value.minutes.short) };
});
</script>

<template>
  <section class="panel today" aria-labelledby="today-title">
    <h2 id="today-title">{{ t('today.title') }}</h2>
    <template v-if="!isPending">
      <p class="figure">{{ say(minutesOf(today)) }}</p>
      <p>{{ t('today.count', today.length) }}</p>
      <p v-if="streak > 1">{{ t('today.streak', streak) }}</p>
      <p v-if="finish.left">{{ t('today.left', { count: finish.left, time: say(finish.minutes) }, finish.left) }}</p>
    </template>
    <RouterLink :to="{ name: 'report' }" class="link">{{ t('today.report') }}</RouterLink>
  </section>
</template>
