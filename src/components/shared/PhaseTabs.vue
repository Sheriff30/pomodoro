<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { useFocus } from '@/composables/useFocus';
import { PHASES } from '@/lib/timer';

const { t } = useI18n();
const { clock, go } = useFocus();
</script>

<template>
  <div role="group" :aria-label="t('phases')" class="tabs">
    <button
      v-for="phase in PHASES"
      :key="phase"
      type="button"
      :aria-pressed="clock.phase === phase"
      @click="go(phase, false)"
    >
      {{ t(`phase.${phase}`) }}
    </button>
  </div>
</template>
