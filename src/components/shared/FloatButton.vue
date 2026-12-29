<script setup lang="ts">
import { PictureInPicture2 } from '@lucide/vue';
import { onBeforeUnmount, shallowRef } from 'vue';
import { useI18n } from 'vue-i18n';

import { useFocus } from '@/composables/useFocus';

type Floating = { requestWindow(size: { width: number; height: number }): Promise<Window> };

const { t } = useI18n();
const { face, clock, isRunning, isDone, settings, toggle } = useFocus();
const floating = (window as unknown as { documentPictureInPicture?: Floating }).documentPictureInPicture;
const target = shallowRef<HTMLElement | null>(null);

/** A small window of its own, above every other one: the clock is there while the work is somewhere else. */
const handleFloat = async () => {
  if (!floating) return;
  const small = await floating.requestWindow({ width: 260, height: 150 }).catch(() => null);
  if (!small) return;
  for (const style of document.head.querySelectorAll('style, link[rel="stylesheet"]'))
    small.document.head.append(style.cloneNode(true));
  small.document.documentElement.className = document.documentElement.className;
  small.document.documentElement.dir = document.documentElement.dir;
  small.addEventListener('pagehide', () => {
    target.value = null;
  });
  target.value = small.document.body;
};
onBeforeUnmount(() => target.value?.ownerDocument.defaultView?.close());
</script>

<template>
  <button
    v-if="floating"
    type="button"
    class="corner"
    :aria-label="t('float')"
    :title="t('float')"
    @click="handleFloat"
  >
    <PictureInPicture2 aria-hidden="true" />
  </button>
  <Teleport v-if="target" :to="target">
    <button type="button" class="float" :data-color="settings.color" :data-letters="settings.font" @click="toggle">
      <small>{{ t(`phase.${clock.phase}`) }}</small>
      <span>{{ face }}</span>
      <small>{{ t(isDone ? 'restart' : isRunning ? 'pause' : 'begin') }}</small>
    </button>
  </Teleport>
</template>
