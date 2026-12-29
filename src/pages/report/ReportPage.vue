<script setup lang="ts">
import { ChevronLeft, ChevronRight } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import { AppSpinner } from '@/components/ui';
import { useDuration } from '@/composables/useDuration';
import { useFocus } from '@/composables/useFocus';
import { useLanguage } from '@/composables/useLanguage';
import { useTitle } from '@/composables/useTitle';
import { bestHours, byHour, byTask, dayOf, inDays, minutesOf, overPlan, streakOf, weekOf } from '@/lib/report';

import HourDial from './HourDial.vue';

const MOST_WEEKS = 11;
const { t } = useI18n();
const { language } = useLanguage();
const { say } = useDuration();
const { tasks, sessions, isPending, isError, refetch, face, clock, together } = useFocus();
useTitle(() => t('report.title'));

const back = ref(0);
const now = new Date();
const locale = computed(() => (language.value === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB'));
const first = computed(() => (language.value === 'ar' ? 6 : 1));
const week = computed(() => weekOf(now, back.value, first.value));
const inWeek = computed(() => inDays(sessions.value, week.value));
const days = computed(() => week.value.map((day) => ({ day, minutes: minutesOf(inDays(inWeek.value, [day])) })));
const most = computed(() => Math.max(60, ...days.value.map(({ minutes }) => minutes)));
const total = computed(() => minutesOf(inWeek.value));
/** Beside the week before, as far into it as this one is: half a week never looks like a bad one. */
const difference = computed(() => {
  const before = weekOf(now, back.value + 1, first.value);
  const until = back.value ? 7 : week.value.indexOf(dayOf(now)) + 1;
  return total.value - minutesOf(inDays(sessions.value, before.slice(0, until)));
});
const titles = computed(() => new Map(tasks.value.map(({ id, title }) => [id, title])));
const shares = computed(() => byTask(inWeek.value).slice(0, 7));
const hours = computed(() => byHour(sessions.value));
const best = computed(() => bestHours(hours.value));
const plan = computed(() => overPlan(tasks.value, sessions.value));
const streak = computed(() => streakOf(sessions.value, now));

const date = (day: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${day}T12:00`).toLocaleDateString(locale.value, options);
const hour = (at: number) =>
  new Date(2026, 0, 1, at % 24).toLocaleTimeString(locale.value, { hour: 'numeric', hour12: true });
</script>

<template>
  <div class="report">
    <RouterLink
      :to="together.code.value ? { name: 'room', params: { code: together.code.value } } : { name: 'home' }"
      class="mini"
    >
      <span>{{ face }}</span> {{ t(`phase.${clock.phase}`) }}
    </RouterLink>
    <h1>{{ t('report.title') }}</h1>
    <div v-if="isPending" class="waiting"><AppSpinner class="size-8" /></div>
    <p v-else-if="isError" role="alert" class="quiet">
      {{ t('loadFailed') }} <button type="button" class="link" @click="refetch()">{{ t('common.retry') }}</button>
    </p>
    <template v-else>
      <section class="panel" aria-labelledby="week-title">
        <div class="week-head">
          <h2 id="week-title">
            {{ date(week[0] ?? '', { day: 'numeric', month: 'long' }) }} –
            {{ date(week[6] ?? '', { day: 'numeric', month: 'long' }) }}
          </h2>
          <div>
            <button
              type="button"
              class="round"
              :disabled="back >= MOST_WEEKS"
              :aria-label="t('report.before')"
              @click="back++"
            >
              <ChevronLeft aria-hidden="true" class="rtl:-scale-x-100" />
            </button>
            <button type="button" class="round" :disabled="back === 0" :aria-label="t('report.after')" @click="back--">
              <ChevronRight aria-hidden="true" class="rtl:-scale-x-100" />
            </button>
          </div>
        </div>
        <p class="figure">{{ say(total) }}</p>
        <p class="quiet">
          {{
            difference
              ? t(`report.${difference > 0 ? 'more' : 'less'}${back ? '' : 'Now'}`, { time: say(Math.abs(difference)) })
              : t('report.same')
          }}
        </p>
        <ol class="bars">
          <li v-for="{ day, minutes } in days" :key="day" :class="{ 'is-today': day === dayOf(now) }">
            <span class="bar-value">{{ minutes ? say(minutes) : '' }}</span>
            <span class="bar" :style="{ '--share': minutes / most }" />
            <span>{{ date(day, { weekday: 'short' }) }}</span>
          </li>
        </ol>
      </section>
      <div class="report-more">
        <section class="panel" aria-labelledby="shares-title">
          <h2 id="shares-title">{{ t('report.where') }}</h2>
          <ol v-if="shares.length" class="shares">
            <li
              v-for="share in shares"
              :key="share.task ?? ''"
              :style="{ '--share': share.minutes / (shares[0]?.minutes ?? 1) }"
            >
              <span dir="auto">{{ titles.get(share.task ?? '') ?? t('report.none') }}</span>
              <span>{{ say(share.minutes) }}</span>
            </li>
          </ol>
          <p v-else class="quiet">{{ t('report.empty') }}</p>
        </section>
        <section class="panel" aria-labelledby="hours-title">
          <h2 id="hours-title">{{ t('report.when') }}</h2>
          <HourDial :hours="hours" :best="best" :label="hour" />
          <p>
            {{ best === null ? t('report.whenLater') : t('report.best', { from: hour(best), to: hour(best + 3) }) }}
          </p>
        </section>
      </div>
      <p v-if="plan !== null || streak > 1" class="panel notes">
        <span v-if="streak > 1">{{ t('today.streak', streak) }}</span>
        <span v-if="plan !== null">{{
          t(plan > 1.05 ? 'report.over' : plan < 0.95 ? 'report.under' : 'report.exact', { times: plan.toFixed(1) })
        }}</span>
      </p>
    </template>
  </div>
</template>
