import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export const TODAY = new Date().toISOString().split("T")[0];
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
export function formatCurrency(value) {
    const num = typeof value === "string" ? parseFloat(value) : value;
    const locale = typeof window !== "undefined" && window.localStorage.getItem("locale") === "en" ? "en-GB" : "es-ES";
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "EUR",
    }).format(num);
}
export function formatDate(dateStr) {
    const locale = typeof window !== "undefined" && window.localStorage.getItem("locale") === "en" ? "en-GB" : "es-ES";
    return new Date(dateStr).toLocaleDateString(locale, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
}
