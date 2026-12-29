<script setup lang="ts">
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { useFocus } from '@/composables/useFocus';

const { t } = useI18n();
const { clock, left, face, isDone, isRunning, toggle } = useFocus();
const LENGTH = 2 * Math.PI * 164;
// When it is over the ring is whole again, as at the start.
const share = computed(() => (isDone.value ? 1 : left.value / clock.value.total));
</script>

<template>
  <button type="button" class="dial" @click="toggle">
    <svg viewBox="0 0 339 339" aria-hidden="true">
      <circle cx="169.5" cy="169.5" r="164" :stroke-dasharray="LENGTH" :stroke-dashoffset="LENGTH * (1 - share)" />
    </svg>
    <span role="timer" class="dial-face">{{ face }}</span>
    <span class="dial-action">{{ t(isDone ? 'restart' : isRunning ? 'pause' : 'begin') }}</span>
  </button>
</template>
