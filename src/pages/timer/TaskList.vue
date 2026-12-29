<script setup lang="ts">
import { Check, Minus, Plus, X } from '@lucide/vue';
import { computed, ref } from 'vue';
import { useI18n } from 'vue-i18n';

import { AppSpinner } from '@/components/ui';
import { useFocus } from '@/composables/useFocus';
import { byTask, dayOf, type Task } from '@/lib/report';

const { t } = useI18n();
const { tasks, sessions, current, isPending, isError, refetch, choose, add, change, remove } = useFocus();
const title = ref('');
const estimate = ref(1);
const spent = computed(() => new Map(byTask(sessions.value).map(({ task, count }) => [task, count])));
const waiting = computed(() => tasks.value.filter(({ isDone }) => !isDone));
/** What was finished with today's work stays in sight today. */
const finished = computed(() => {
  const today = new Set(sessions.value.filter(({ at }) => dayOf(at) === dayOf(new Date())).map(({ task }) => task));
  return tasks.value.filter(({ id, isDone }) => isDone && (today.has(id) || justDone.value.has(id)));
});
const justDone = ref(new Set<string>());

const handleAdd = () => {
  if (!title.value.trim()) return;
  const task: Task = { id: crypto.randomUUID(), title: title.value.trim(), estimate: estimate.value, isDone: false };
  add(task);
  if (!current.value) choose(task);
  title.value = '';
  estimate.value = 1;
};
const handleDone = (task: Task) => {
  justDone.value = new Set([...justDone.value, task.id]);
  change({ ...task, isDone: !task.isDone });
};
</script>

<template>
  <section id="tasks" class="panel" aria-labelledby="tasks-title">
    <h2 id="tasks-title">{{ t('tasks.title') }}</h2>
    <div v-if="isPending" class="waiting"><AppSpinner class="size-6" /></div>
    <p v-else-if="isError" role="alert" class="quiet">
      {{ t('loadFailed') }} <button type="button" class="link" @click="refetch()">{{ t('common.retry') }}</button>
    </p>
    <ul v-else class="tasks">
      <li
        v-for="task in [...waiting, ...finished]"
        :key="task.id"
        :class="{ 'is-current': task.id === current?.id, 'is-done': task.isDone }"
      >
        <button
          type="button"
          class="tick"
          :aria-pressed="task.isDone"
          :aria-label="t('tasks.done', { task: task.title })"
          @click="handleDone(task)"
        >
          <Check aria-hidden="true" />
        </button>
        <button
          type="button"
          class="task"
          :aria-pressed="task.id === current?.id"
          :disabled="task.isDone"
          @click="choose(task)"
        >
          <span dir="auto">{{ task.title }}</span>
          <span :aria-label="t('tasks.count', { done: spent.get(task.id) ?? 0, of: task.estimate })" role="img">
            <span dir="ltr">{{ spent.get(task.id) ?? 0 }}/{{ task.estimate }}</span>
          </span>
        </button>
        <button type="button" class="drop" :aria-label="t('tasks.remove', { task: task.title })" @click="remove(task)">
          <X aria-hidden="true" />
        </button>
      </li>
      <li v-if="!waiting.length && !finished.length" class="quiet">{{ t('tasks.empty') }}</li>
    </ul>
    <form class="task-add" @submit.prevent="handleAdd">
      <input
        v-model="title"
        type="text"
        dir="auto"
        maxlength="120"
        :placeholder="t('tasks.placeholder')"
        :aria-label="t('tasks.placeholder')"
      />
      <span role="group" :aria-label="t('tasks.estimate')">
        <button type="button" :disabled="estimate <= 1" :aria-label="t('tasks.fewer')" @click="estimate--">
          <Minus aria-hidden="true" />
        </button>
        <output>{{ estimate }}</output>
        <button type="button" :disabled="estimate >= 12" :aria-label="t('tasks.further')" @click="estimate++">
          <Plus aria-hidden="true" />
        </button>
      </span>
      <button type="submit" class="pill">{{ t('tasks.add') }}</button>
    </form>
  </section>
</template>
