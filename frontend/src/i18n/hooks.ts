import { useI18n } from './I18nProvider';
import { catalogs } from './catalogs';

export function useCatalog(): typeof catalogs.es {
  try {
    const { locale } = useI18n();
    return (catalogs[locale] || catalogs.es) as typeof catalogs.es;
  } catch (e) {
    console.warn("useCatalog error:", e);
    return catalogs.es;
  }
}
