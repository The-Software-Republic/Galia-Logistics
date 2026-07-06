import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { catalogs, defaultLocale, supportedLocales, type Locale } from "./catalogs";

type I18nContextValue = {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string, params?: Record<string, string | number>) => string;
};

const I18nContext = createContext<I18nContextValue | null>(null);

function detectLocale(): Locale {
  if (typeof window === "undefined") return defaultLocale;
  const stored = window.localStorage.getItem("locale");
  if (supportedLocales.includes(stored as Locale)) return stored as Locale;
  const browser = navigator.language.slice(0, 2).toLowerCase() as Locale;
  return supportedLocales.includes(browser) ? browser : defaultLocale;
}

function lookup(locale: Locale, key: string) {
  const catalog = catalogs[locale as keyof typeof catalogs] ?? catalogs[defaultLocale];
  return key.split(".").reduce<any>((acc, part) => acc?.[part], catalog);
}

function interpolate(text: string, params?: Record<string, string | number>) {
  if (!params) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (_, token) => String(params[token] ?? ""));
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(detectLocale);

  const setLocale = (next: Locale) => {
    setLocaleState(next);
    window.localStorage.setItem("locale", next);
    document.documentElement.lang = next;
  };

  useEffect(() => {
    document.documentElement.lang = locale;
    window.localStorage.setItem("locale", locale);
  }, [locale]);

  const value = useMemo<I18nContextValue>(() => ({
    locale,
    setLocale,
    t: (key, params) => {
      const raw = lookup(locale, key) ?? lookup(defaultLocale, key);
      return typeof raw === "string" ? interpolate(raw, params) : key;
    },
  }), [locale]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used within I18nProvider");
  return ctx;
}
