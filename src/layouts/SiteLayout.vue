<script setup lang="ts">
import { Bell, BellOff, FastForward, Users, Volume2, VolumeX } from '@lucide/vue';
import { ref, watchEffect } from 'vue';
import { useI18n } from 'vue-i18n';
import { RouterLink, RouterView } from 'vue-router';

import AccountMenu from '@/components/shared/AccountMenu.vue';
import FloatButton from '@/components/shared/FloatButton.vue';
import MadeBy from '@/components/shared/MadeBy.vue';
import SettingsDialog from '@/components/shared/SettingsDialog.vue';
import TogetherDialog from '@/components/shared/TogetherDialog.vue';
import { AppMenuItem } from '@/components/ui';
import { provideFocus } from '@/composables/useFocus';
import { useToast } from '@/composables/useToast';

const { t } = useI18n();
const { toast } = useToast();
const { settings, applySettings, hasAlerts, setAlerts, together } = provideFocus();
// On the root, where the windows that open above the page can see it too.
watchEffect(() => {
  document.documentElement.dataset.color = settings.value.color;
  document.documentElement.dataset.letters = settings.value.font;
});
const isSettingsOpen = ref(false);
const isTogetherOpen = ref(false);

const handleSwitch = (what: 'auto' | 'sound') => {
  applySettings({ ...settings.value, [what]: !settings.value[what] });
  toast(t(`switch.${what}.${settings.value[what] ? 'isOn' : 'isOff'}`));
};
const handleAlerts = async () => {
  const isAllowed = await setAlerts(!hasAlerts.value);
  toast(
    t(isAllowed ? `switch.alerts.${hasAlerts.value ? 'isOn' : 'isOff'}` : 'switch.alerts.refused'),
    isAllowed ? 'success' : 'danger',
  );
};
const canAlert = 'Notification' in window;
</script>

<template>
  <a
    href="#main"
    class="sr-only z-60 rounded-md bg-fg px-3 py-2 text-fg-inverse focus:not-sr-only focus:fixed focus:start-3 focus:top-3"
  >
    {{ t('app.skip') }}
  </a>
  <div class="page">
    <header class="top">
      <button
        v-if="!together.code.value"
        type="button"
        class="corner"
        :aria-label="t('together.title')"
        @click="isTogetherOpen = true"
      >
        <Users aria-hidden="true" /><span>{{ t('together.title') }}</span>
      </button>
      <span v-else class="corner"><Users aria-hidden="true" />{{ together.room.value?.people.length }}</span>
      <RouterLink :to="{ name: 'home' }" class="logo">{{ t('app.name') }}</RouterLink>
      <nav :aria-label="t('nav.main')">
        <FloatButton />
        <AccountMenu :has-themes="false">
          <AppMenuItem @select="handleSwitch('auto')">
            <FastForward aria-hidden="true" class="rtl:-scale-x-100" />{{
              t(settings.auto ? 'switch.auto.off' : 'switch.auto.on')
            }}
          </AppMenuItem>
          <AppMenuItem @select="handleSwitch('sound')">
            <component :is="settings.sound ? VolumeX : Volume2" aria-hidden="true" />{{
              t(settings.sound ? 'switch.sound.off' : 'switch.sound.on')
            }}
          </AppMenuItem>
          <AppMenuItem v-if="canAlert" @select="handleAlerts">
            <component :is="hasAlerts ? BellOff : Bell" aria-hidden="true" />{{
              t(hasAlerts ? 'switch.alerts.off' : 'switch.alerts.on')
            }}
          </AppMenuItem>
        </AccountMenu>
      </nav>
    </header>
    <main id="main" tabindex="-1" class="outline-none"><RouterView @settings="isSettingsOpen = true" /></main>
    <footer class="foot"><MadeBy /></footer>
    <SettingsDialog v-model:open="isSettingsOpen" />
    <TogetherDialog v-model:open="isTogetherOpen" />
  </div>
</template>
