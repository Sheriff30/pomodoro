import { useI18n } from 'vue-i18n';

/** "1 h 35 min", in the reader's words. */
export function useDuration() {
  const { t } = useI18n();
  const say = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const rest = Math.round(minutes % 60);
    return [hours ? t('hours', { hours }) : '', rest || !hours ? t('minutes', { minutes: rest }) : '']
      .filter(Boolean)
      .join(' ');
  };
  return { say };
}
