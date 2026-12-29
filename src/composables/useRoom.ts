import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query';
import { useLocalStorage } from '@vueuse/core';
import { computed, ref, toValue, type MaybeRefOrGetter } from 'vue';
import { useI18n } from 'vue-i18n';

import { type Room, roomApi } from '@/api/room';
import { useToast } from '@/composables/useToast';
import type { Clock } from '@/lib/timer';

const code = ref('');
const EVERY = 3000;

/** One clock for several people. The end of it is known ahead, so asking now and then is enough to keep in step. */
export function useRoom(doing: MaybeRefOrGetter<string>) {
  const { t } = useI18n();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const name = useLocalStorage('pomodoro.name', '');
  const queryKey = computed(() => ['room', code.value]);
  const { data, isPending, isError } = useQuery({
    queryKey,
    queryFn: () => roomApi.visit(code.value, name.value, toValue(doing)),
    enabled: () => code.value !== '' && name.value !== '',
    refetchInterval: EVERY,
    // Whoever is working looks elsewhere, and is still in the room.
    refetchIntervalInBackground: true,
    staleTime: 0,
  });
  const { mutate: move } = useMutation({
    mutationFn: ({ clock, version }: { clock: Clock; version: number }) => roomApi.move(code.value, version, clock),
    onMutate: async ({ clock }) => {
      await queryClient.cancelQueries({ queryKey: queryKey.value });
      queryClient.setQueryData<Room | null>(queryKey.value, (room) => room && { ...room, clock });
    },
    onError: () => toast(t('failed'), 'danger'),
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKey.value }),
  });

  return {
    code,
    name,
    room: computed(() => (code.value && name.value ? data.value : undefined)),
    isEntering: computed(() => code.value !== '' && name.value !== '' && isPending.value),
    isMissing: computed(
      () => code.value !== '' && name.value !== '' && (data.value === null || (isError.value && !data.value)),
    ),
    move: (clock: Clock) => {
      if (data.value) move({ clock, version: data.value.version });
    },
  };
}
