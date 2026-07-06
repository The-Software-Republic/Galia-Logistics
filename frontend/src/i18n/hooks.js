import { useI18n } from './I18nProvider';
import { catalogs } from './catalogs';
export function useCatalog() {
    try {
        const { locale } = useI18n();
        return (catalogs[locale] || catalogs.es);
    }
    catch (e) {
        console.warn("useCatalog error:", e);
        return catalogs.es;
    }
}
