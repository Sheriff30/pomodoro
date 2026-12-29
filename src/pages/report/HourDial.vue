<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

type Props = { hours: number[]; best: number | null; label: (hour: number) => string };

const { hours, best, label } = defineProps<Props>();
const { t } = useI18n();
const most = computed(() => Math.max(1, ...hours));
const point = (hour: number, radius: number) => {
  const angle = (hour / 24) * 2 * Math.PI - Math.PI / 2;
  return `${(120 + radius * Math.cos(angle)).toFixed(1)} ${(120 + radius * Math.sin(angle)).toFixed(1)}`;
};
/** The day as a clock face: a slice for every hour, as long as the work done in it. */
const slices = computed(() =>
  hours.map((minutes, hour) => {
    const radius = 38 + (minutes / most.value) * 62;
    const [from, to] = [hour + 0.08, hour + 0.92];
    return {
      hour,
      isBest: best !== null && (hour - best + 24) % 24 < 3,
      path: `M${point(from, 34)}L${point(from, radius)}A${radius} ${radius} 0 0 1 ${point(to, radius)}L${point(to, 34)}A34 34 0 0 0 ${point(from, 34)}Z`,
    };
  }),
);
</script>

<template>
  <svg viewBox="0 0 240 240" class="hours" role="img" :aria-label="t('report.when')">
    <circle cx="120" cy="120" r="102" />
    <path v-for="{ hour, isBest, path } in slices" :key="hour" :d="path" :class="{ 'is-best': isBest }" />
    <text x="120" y="9">{{ label(0) }}</text>
    <text x="238" y="124" class="is-end">{{ label(6) }}</text>
    <text x="120" y="239">{{ label(12) }}</text>
    <text x="2" y="124" class="is-start">{{ label(18) }}</text>
  </svg>
</template>
