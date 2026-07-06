import { useI18n } from '@/i18n';
export function useIsEs() {
    const { locale } = useI18n();
    return locale === 'es';
}
