<script setup lang="ts">
import { Link } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink } from 'vue-router';

import { roomApi } from '@/api/room';
import { AppSpinner } from '@/components/ui';
import { useFocus } from '@/composables/useFocus';
import { useToast } from '@/composables/useToast';

const { t } = useI18n();
const { toast } = useToast();
const { together } = useFocus();
const { room, code, name, isEntering, isMissing } = together;
const typed = ref('');
const link = computed(() => `${location.origin}/r/${code.value}`);

const handleCopy = async () => {
  try {
    await navigator.clipboard.writeText(link.value);
    toast(t('room.copied'));
  } catch {
    toast(link.value, 'info');
  }
};
/** The others see it at once, not in half a minute. */
const handleLeave = () => void roomApi.leave(code.value).catch(() => undefined);
</script>

<template>
  <section class="panel room" aria-labelledby="room-title">
    <h2 id="room-title">
      {{ t('room.title') }} <bdi class="room-code">{{ code }}</bdi>
    </h2>
    <form v-if="!name" class="task-add" @submit.prevent="name = typed.trim()">
      <input
        v-model="typed"
        type="text"
        dir="auto"
        required
        maxlength="30"
        autocomplete="given-name"
        :placeholder="t('together.name')"
        :aria-label="t('together.name')"
      />
      <button type="submit" class="pill">{{ t('together.enter') }}</button>
    </form>
    <div v-else-if="isEntering" class="waiting"><AppSpinner class="size-6" /></div>
    <p v-else-if="isMissing" role="alert" class="quiet">
      {{ t('room.missing') }} <RouterLink :to="{ name: 'home' }" class="link">{{ t('room.alone') }}</RouterLink>
    </p>
    <template v-else>
      <ul class="people">
        <li v-for="(person, index) in room?.people" :key="index">
          <span aria-hidden="true">{{ [...person.name][0] }}</span>
          <p>
            <bdi>{{ person.name }}</bdi><template v-if="person.isMe">{{ ` ${t('room.you')}` }}</template>
            <small dir="auto">{{ person.doing || t('room.quiet') }}</small>
          </p>
        </li>
      </ul>
      <p class="quiet">{{ t('room.text') }}</p>
      <div class="room-do">
        <button type="button" class="pill" @click="handleCopy"><Link aria-hidden="true" />{{ t('room.copy') }}</button>
        <RouterLink :to="{ name: 'home' }" class="link" @click="handleLeave">{{ t('room.leave') }}</RouterLink>
      </div>
    </template>
  </section>
</template>
