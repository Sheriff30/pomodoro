<script setup lang="ts">
import { useEventListener } from '@vueuse/core';
import { watch } from 'vue';
import { useI18n } from 'vue-i18n';

import PhaseTabs from '@/components/shared/PhaseTabs.vue';
import RoundDots from '@/components/shared/RoundDots.vue';
import TimeDial from '@/components/shared/TimeDial.vue';
import { useFocus } from '@/composables/useFocus';
import { useTitle } from '@/composables/useTitle';

import RoomCard from './RoomCard.vue';
import TaskList from './TaskList.vue';
import TodayCard from './TodayCard.vue';

type Props = { code?: string };

const { code = '' } = defineProps<Props>();
const emit = defineEmits<{ settings: [] }>();
const { t } = useI18n();
const { together, face, isRunning, clock, toggle } = useFocus();
watch(
  () => code,
  (value) => {
    together.code.value = value.toUpperCase();
  },
  { immediate: true },
);
useTitle(() => {
  if (!isRunning.value) return t('tab');
  return clock.value.phase === 'pomodoro' ? face.value : `${face.value} ${t(`phase.${clock.value.phase}`)}`;
});
useEventListener(document, 'keydown', (event) => {
  // The space bar starts and stops it, unless it is meant for something on the page.
  if (event.code !== 'Space' || event.repeat || event.target !== document.body) return;
  event.preventDefault();
  toggle();
});
</script>

<template>
  <h1 class="sr-only">{{ t('tab') }}</h1>
  <section :aria-label="t('clock')" class="timer">
    <PhaseTabs />
    <TimeDial />
    <RoundDots />
    <button type="button" class="gear" :aria-label="t('settings.title')" @click="emit('settings')">
      <svg viewBox="0 0 27 28" aria-hidden="true">
        <path
          fill-rule="evenodd"
          d="M23.81 15.37l2.92 2.31c.27.22.34.6.17.9l-2.78 4.85c-.17.3-.53.42-.84.3l-3.46-1.41c-.71.56-1.49 1.03-2.34 1.38l-.52 3.71c-.06.33-.34.59-.69.59h-5.55a.7.7 0 0 1-.69-.59L9.51 23.7a9.7 9.7 0 0 1-2.34-1.38l-3.46 1.41a.7.7 0 0 1-.84-.3L.09 18.58a.7.7 0 0 1 .17-.9l2.93-2.31a10.6 10.6 0 0 1 0-2.74L.26 10.32a.7.7 0 0 1-.17-.9l2.78-4.85c.17-.3.53-.42.84-.3l3.46 1.41A9.7 9.7 0 0 1 9.51 4.3l.52-3.71c.06-.33.34-.59.69-.59h5.55c.35 0 .63.26.7.59l.52 3.71c.84.35 1.63.82 2.34 1.38l3.46-1.41c.31-.13.67 0 .84.3l2.78 4.85c.17.31.09.69-.17.9l-2.93 2.31a10.6 10.6 0 0 1 0 2.74ZM8.64 14a4.86 4.86 0 1 0 9.71 0 4.86 4.86 0 0 0-9.71 0Z"
        />
      </svg>
    </button>
  </section>
  <RoomCard v-if="together.code.value" />
  <div class="below">
    <TaskList />
    <TodayCard />
  </div>
</template>
