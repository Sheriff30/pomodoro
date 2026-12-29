<script setup lang="ts">
import { Check, ChevronDown, ChevronUp } from '@lucide/vue';
import { computed, reactive, watch } from 'vue';
import { useI18n } from 'vue-i18n';

import { useFocus } from '@/composables/useFocus';
import { COLORS, FONTS, minutesFrom, MOST_MINUTES } from '@/lib/settings';
import { type Phase, PHASES } from '@/lib/timer';

import AppModal from './AppModal.vue';

const isOpen = defineModel<boolean>('open', { required: true });
const { t } = useI18n();
const { settings, applySettings } = useFocus();
// Nothing changes behind the window until Apply is pressed.
const draft = reactive({ ...settings.value, minutes: { ...settings.value.minutes } });
watch(isOpen, (open) => {
  if (open) Object.assign(draft, settings.value, { minutes: { ...settings.value.minutes } });
});
const wrong = computed(() => PHASES.filter((phase) => minutesFrom(draft.minutes[phase]) === null));

const handleStep = (phase: Phase, step: number) => {
  draft.minutes[phase] = Math.min(MOST_MINUTES, Math.max(1, (minutesFrom(draft.minutes[phase]) ?? 1) + step));
};
const handleApply = () => {
  if (wrong.value.length) return;
  applySettings({ ...draft, minutes: { ...draft.minutes } });
  isOpen.value = false;
};
</script>

<template>
  <AppModal v-model:open="isOpen" :title="t('settings.title')">
    <form class="settings" novalidate @submit.prevent="handleApply">
      <fieldset class="settings-time">
        <legend>{{ t('settings.time') }}</legend>
        <div>
          <div v-for="phase in PHASES" :key="phase" class="time-field">
            <label :for="`minutes-${phase}`">{{ t(`phase.${phase}`) }}</label>
            <span :class="{ 'is-wrong': wrong.includes(phase) }">
              <input
                :id="`minutes-${phase}`"
                v-model.number="draft.minutes[phase]"
                type="number"
                inputmode="numeric"
                min="1"
                :max="MOST_MINUTES"
                :aria-invalid="wrong.includes(phase)"
              />
              <span>
                <button
                  type="button"
                  tabindex="-1"
                  :aria-label="t('settings.more', { phase: t(`phase.${phase}`) })"
                  @click="handleStep(phase, 1)"
                >
                  <ChevronUp aria-hidden="true" />
                </button>
                <button
                  type="button"
                  tabindex="-1"
                  :aria-label="t('settings.less', { phase: t(`phase.${phase}`) })"
                  @click="handleStep(phase, -1)"
                >
                  <ChevronDown aria-hidden="true" />
                </button>
              </span>
            </span>
          </div>
        </div>
        <p v-if="wrong.length" role="alert">{{ t('settings.wrong', { most: MOST_MINUTES }) }}</p>
      </fieldset>
      <fieldset class="settings-row">
        <legend>{{ t('settings.font') }}</legend>
        <label v-for="font in FONTS" :key="font" class="font-option" :data-letters="font">
          <input
            v-model="draft.font"
            type="radio"
            name="font"
            :value="font"
            class="sr-only"
            :aria-label="t(`fonts.${font}`)"
          />
          <span aria-hidden="true">Aa</span>
        </label>
      </fieldset>
      <fieldset class="settings-row">
        <legend>{{ t('settings.color') }}</legend>
        <label v-for="color in COLORS" :key="color" class="color-option" :data-color="color">
          <input
            v-model="draft.color"
            type="radio"
            name="color"
            :value="color"
            class="sr-only"
            :aria-label="t(`colors.${color}`)"
          />
          <Check aria-hidden="true" />
        </label>
      </fieldset>
      <button type="submit" class="apply">{{ t('settings.apply') }}</button>
    </form>
  </AppModal>
</template>
