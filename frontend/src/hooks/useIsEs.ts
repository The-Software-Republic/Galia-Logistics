import { useI18n } from '@/i18n';

export function useIsEs(): boolean {
  const { locale } = useI18n();
  return locale === 'es';
}
