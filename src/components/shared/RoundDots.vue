<script setup lang="ts">
import { useI18n } from 'vue-i18n';

import { useFocus } from '@/composables/useFocus';
import { ROUNDS } from '@/lib/timer';

const { t } = useI18n();
const { rounds, isDone, next, go, current, isPending } = useFocus();
</script>

<template>
  <div class="rounds">
    <div role="img" :aria-label="t('rounds', { done: Math.min(rounds, ROUNDS), of: ROUNDS })">
      <span v-for="round in ROUNDS" :key="round" :class="{ 'is-done': round <= rounds }" />
    </div>
    <button v-if="isDone" type="button" class="link" @click="go(next, true)">{{ t(`start.${next}`) }}</button>
    <p v-else-if="current" dir="auto">{{ current.title }}</p>
    <a v-else-if="!isPending" href="#tasks">{{ t('choose') }}</a>
  </div>
</template>
