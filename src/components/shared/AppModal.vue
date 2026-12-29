<script setup lang="ts">
import { X } from '@lucide/vue';
import { DialogClose, DialogContent, DialogOverlay, DialogPortal, DialogRoot, DialogTitle } from 'reka-ui';
import { useI18n } from 'vue-i18n';

type Props = { title: string };

const { title } = defineProps<Props>();
const isOpen = defineModel<boolean>('open', { required: true });
const { t } = useI18n();
</script>

<template>
  <DialogRoot v-model:open="isOpen">
    <DialogPortal>
      <DialogOverlay class="modal-back">
        <DialogContent class="modal" :aria-describedby="undefined">
          <header>
            <DialogTitle>{{ title }}</DialogTitle>
            <DialogClose class="modal-close" :aria-label="t('common.close')"><X aria-hidden="true" /></DialogClose>
          </header>
          <slot />
        </DialogContent>
      </DialogOverlay>
    </DialogPortal>
  </DialogRoot>
</template>
