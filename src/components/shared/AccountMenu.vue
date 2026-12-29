<script setup lang="ts">
import { Languages, LogIn, LogOut, Moon, Sun, UserPlus, UserRound } from '@lucide/vue';
import { computed, onMounted } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute, useRouter } from 'vue-router';

import { AppMenu, AppMenuItem } from '@/components/ui';
import { useLanguage } from '@/composables/useLanguage';
import { useTheme } from '@/composables/useTheme';
import { useToast } from '@/composables/useToast';
import { useSessionStore } from '@/stores/session';

type Props = {
  /** Where there is one look only, the theme isn't offered. */
  hasThemes?: boolean;
};

const { hasThemes = true } = defineProps<Props>();
const { t } = useI18n();
const route = useRoute();
const router = useRouter();
const session = useSessionStore();
const { theme, setTheme } = useTheme();
const { language, setLanguage } = useLanguage();
const { toast } = useToast();
const member = computed(() => (session.user && !session.user.isGuest ? session.user : null));
const name = computed(() => member.value?.name || member.value?.email || '');

const handleGo = (page: 'login' | 'sign-up') => router.push({ name: page, query: { next: route.fullPath } });
const handleSignOut = async () => {
  await session.signOut().catch(() => undefined);
  toast(t('account.signedOut'));
};
onMounted(() => void session.ready());
</script>

<template>
  <AppMenu>
    <template #trigger>
      <button
        type="button"
        class="account cursor-pointer focus-ring"
        :aria-label="member ? t('account.open', { name }) : t('account.guest')"
      >
        <span v-if="member" aria-hidden="true" class="account-letter">{{ [...name][0] }}</span>
        <UserRound v-else aria-hidden="true" class="size-5" />
      </button>
    </template>
    <div class="mb-1 max-w-64 border-b border-border-subtle px-2 pt-1 pb-2">
      <p class="truncate text-sm font-medium text-fg">
        <bdi>{{ member ? name : t('account.visitor') }}</bdi>
      </p>
      <p class="text-xs text-fg-muted">
        <bdi>{{ member ? member.email : t('account.visitorHint') }}</bdi>
      </p>
    </div>
    <template v-if="!member">
      <AppMenuItem @select="handleGo('sign-up')">
        <UserPlus aria-hidden="true" />
        {{ t('auth.signUp.title') }}
      </AppMenuItem>
      <AppMenuItem @select="handleGo('login')">
        <LogIn aria-hidden="true" class="rtl:-scale-x-100" />
        {{ t('auth.login.title') }}
      </AppMenuItem>
    </template>
    <slot />
    <AppMenuItem v-if="hasThemes" @select="setTheme(theme === 'dark' ? 'light' : 'dark')">
      <component :is="theme === 'dark' ? Sun : Moon" aria-hidden="true" />
      {{ t(theme === 'dark' ? 'app.toLight' : 'app.toDark') }}
    </AppMenuItem>
    <AppMenuItem :lang="language === 'ar' ? 'en' : 'ar'" @select="setLanguage(language === 'ar' ? 'en' : 'ar')">
      <Languages aria-hidden="true" />
      {{ t('app.other') }}
    </AppMenuItem>
    <AppMenuItem v-if="member" @select="handleSignOut">
      <LogOut aria-hidden="true" class="rtl:-scale-x-100" />
      {{ t('account.signOut') }}
    </AppMenuItem>
  </AppMenu>
</template>
