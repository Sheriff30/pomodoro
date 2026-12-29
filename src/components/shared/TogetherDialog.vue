<script setup lang="ts">
import { useMutation } from '@tanstack/vue-query';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRouter } from 'vue-router';

import { roomApi } from '@/api/room';
import { useFocus } from '@/composables/useFocus';
import { useToast } from '@/composables/useToast';

import AppModal from './AppModal.vue';

const isOpen = defineModel<boolean>('open', { required: true });
const { t } = useI18n();
const router = useRouter();
const { toast } = useToast();
const { settings, together } = useFocus();
const name = ref(together.name.value);
const code = ref('');

const { mutate: open, isPending } = useMutation({
  mutationFn: () => roomApi.open(settings.value.minutes),
  onSuccess: (made) => handleEnter(made),
  onError: () => toast(t('failed'), 'danger'),
});
const handleEnter = (to: string) => {
  together.name.value = name.value.trim();
  isOpen.value = false;
  void router.push({ name: 'room', params: { code: to.trim().toUpperCase() } });
};
</script>

<template>
  <AppModal v-model:open="isOpen" :title="t('together.title')">
    <form class="settings together" @submit.prevent="code.trim() ? handleEnter(code) : open()">
      <p>{{ t('together.text') }}</p>
      <label>
        {{ t('together.name') }}
        <input
          v-model="name"
          type="text"
          dir="auto"
          required
          maxlength="30"
          autocomplete="given-name"
          pattern=".*\S.*"
        />
      </label>
      <label>
        {{ t('together.code') }}
        <input
          v-model="code"
          type="text"
          dir="ltr"
          maxlength="6"
          autocomplete="off"
          autocapitalize="characters"
          class="uppercase"
        />
      </label>
      <button type="submit" class="apply" :disabled="isPending">
        {{ t(code.trim() ? 'together.enter' : 'together.open') }}
      </button>
    </form>
  </AppModal>
</template>
