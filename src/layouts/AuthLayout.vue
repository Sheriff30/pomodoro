<script setup lang="ts">
import { RouterLink, RouterView } from 'vue-router';

import AppLogo from '@/components/shared/AppLogo.vue';
import LanguageToggle from '@/components/shared/LanguageToggle.vue';
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header class="flex items-center justify-between p-4">
      <RouterLink :to="{ name: 'home' }" class="rounded-md focus-ring"><AppLogo /></RouterLink>
      <div class="flex items-center gap-1">
        <LanguageToggle />
      </div>
    </header>
    <main class="mx-auto flex w-full max-w-sm grow flex-col justify-center px-4 py-10">
      <RouterView />
    </main>
  </div>
</template>
