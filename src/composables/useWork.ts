import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { useLocalStorage } from '@vueuse/core';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

import { type Focus, focusApi } from '@/api/focus';
import type { Language } from '@/app/i18n';
import { useToast } from '@/composables/useToast';
import type { Session, Task } from '@/lib/report';

const FOCUS = ['focus'];

/** Tasks, and the pomodoros spent on them. A change shows at once, and goes back if it is refused. */
export function useWork() {
  const { t, locale } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: FOCUS,
    queryFn: () => focusApi.read(locale.value as Language),
    staleTime: 60_000,
  });
  const chosen = useLocalStorage('pomodoro.task', '');
  const tasks = computed(() => data.value?.tasks ?? []);
  const current = computed(() => tasks.value.find(({ id, isDone }) => id === chosen.value && !isDone));

  const useChange = <T>(mutationFn: (input: T) => Promise<void>, change: (focus: Focus, input: T) => Focus) =>
    useMutation({
      mutationFn,
      onMutate: async (input: T) => {
        await queryClient.cancelQueries({ queryKey: FOCUS });
        const before = queryClient.getQueryData<Focus>(FOCUS);
        if (before) queryClient.setQueryData(FOCUS, change(before, input));
        return before;
      },
      onError: (_error, _input, before) => {
        queryClient.setQueryData(FOCUS, before);
        toast(t('failed'), 'danger');
      },
      onSettled: () => queryClient.invalidateQueries({ queryKey: FOCUS }),
    }).mutate;

  return {
    tasks,
    sessions: computed(() => data.value?.sessions ?? []),
    saved: computed(() => data.value?.settings),
    isPending,
    isError,
    refetch,
    current,
    choose: (task: Task) => {
      chosen.value = task.id === chosen.value ? '' : task.id;
    },
    add: useChange(focusApi.addTask, (focus, task: Task) => ({ ...focus, tasks: [...focus.tasks, task] })),
    change: useChange(focusApi.changeTask, (focus, task: Task) => ({
      ...focus,
      tasks: focus.tasks.map((each) => (each.id === task.id ? task : each)),
    })),
    remove: useChange(focusApi.removeTask, (focus, task: Task) => ({
      ...focus,
      tasks: focus.tasks.filter(({ id }) => id !== task.id),
      sessions: focus.sessions.map((each) => (each.task === task.id ? { ...each, task: null } : each)),
    })),
    log: useChange(focusApi.log, (focus, session: Session) => ({ ...focus, sessions: [session, ...focus.sessions] })),
    saveSettings: useChange(focusApi.saveSettings, (focus, settings: Focus['settings']) => ({ ...focus, settings })),
  };
}
