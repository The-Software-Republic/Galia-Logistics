import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { catalogs, defaultLocale, supportedLocales } from "./catalogs";
const I18nContext = createContext(null);
function detectLocale() {
    if (typeof window === "undefined")
        return defaultLocale;
    const stored = window.localStorage.getItem("locale");
    if (supportedLocales.includes(stored))
        return stored;
    const browser = navigator.language.slice(0, 2).toLowerCase();
    return supportedLocales.includes(browser) ? browser : defaultLocale;
}
function lookup(locale, key) {
    const catalog = catalogs[locale] ?? catalogs[defaultLocale];
    return key.split(".").reduce((acc, part) => acc?.[part], catalog);
}
function interpolate(text, params) {
    if (!params)
        return text;
    return text.replace(/\{\{(\w+)\}\}/g, (_, token) => String(params[token] ?? ""));
}
export function I18nProvider({ children }) {
    const [locale, setLocaleState] = useState(detectLocale);
    const setLocale = (next) => {
        setLocaleState(next);
        window.localStorage.setItem("locale", next);
        document.documentElement.lang = next;
    };
    useEffect(() => {
        document.documentElement.lang = locale;
        window.localStorage.setItem("locale", locale);
    }, [locale]);
    const value = useMemo(() => ({
        locale,
        setLocale,
        t: (key, params) => {
            const raw = lookup(locale, key) ?? lookup(defaultLocale, key);
            return typeof raw === "string" ? interpolate(raw, params) : key;
        },
    }), [locale]);
    return _jsx(I18nContext.Provider, { value: value, children: children });
}
export function useI18n() {
    const ctx = useContext(I18nContext);
    if (!ctx)
        throw new Error("useI18n must be used within I18nProvider");
    return ctx;
}
