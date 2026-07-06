import { AxiosError } from "axios";
import { catalogs } from "@/i18n/catalogs";
/**
 * Get catalog error key for HTTP status code
 */
function getErrorTypeFromStatus(status) {
    switch (status) {
        case 401:
            return "unauthorized";
        case 403:
            return "forbidden";
        case 404:
            return "notFound";
        case 400:
            return "badRequest";
        case 409:
            return "conflict";
        case 422:
            return "validation";
        case 500:
        case 502:
        case 503:
        case 504:
            return "serverError";
        default:
            return "unknown";
    }
}
/**
 * Extract detailed error message from backend response
 */
export function extractDetailedMessage(data) {
    if (!data)
        return null;
    // Direct string message
    if (typeof data === "string")
        return data;
    // Django REST framework detail field
    if (typeof data === "object" && "detail" in data) {
        const detail = data.detail;
        if (typeof detail === "string")
            return detail;
    }
    // Validation errors (field: [messages])
    if (typeof data === "object") {
        const messages = [];
        for (const [key, value] of Object.entries(data)) {
            if (Array.isArray(value)) {
                messages.push(...value.map((v) => String(v)));
            }
            else if (typeof value === "string") {
                messages.push(`${key}: ${value}`);
            }
            else if (typeof value === "object") {
                messages.push(`${key}: ${JSON.stringify(value)}`);
            }
            else {
                messages.push(String(value));
            }
        }
        return messages.length > 0 ? messages.join("; ") : null;
    }
    return null;
}
/**
 * Get translated error message from catalog
 */
function getTranslatedMessage(errorType, locale = "en") {
    const catalog = catalogs[locale] || catalogs.en;
    const errorCatalog = catalog.errors;
    switch (errorType) {
        case "unauthorized":
            return errorCatalog.unauthorized;
        case "forbidden":
            return errorCatalog.forbidden;
        case "notFound":
            return errorCatalog.notFound;
        case "badRequest":
            return errorCatalog.badRequest;
        case "conflict":
            return errorCatalog.conflict;
        case "validation":
            return errorCatalog.validation;
        case "serverError":
            return errorCatalog.serverError;
        case "networkError":
            return errorCatalog.networkError;
        case "timeout":
            return errorCatalog.timeout;
        default:
            return errorCatalog.unexpectedError;
    }
}
/**
 * Parse Axios error into structured ApiErrorInfo with translation
 */
export function parseApiError(error, locale = "en") {
    let errorType = "unknown";
    let details = null;
    let detailedMessage = null;
    if (error instanceof AxiosError) {
        const status = error.response?.status;
        errorType = getErrorTypeFromStatus(status);
        details = error.response?.data;
        detailedMessage = extractDetailedMessage(details);
        // Check for timeout
        if (error.code === "ECONNABORTED") {
            errorType = "timeout";
        }
    }
    else if (error instanceof Error) {
        // Check for network error (no response status available)
        if (error.message.includes("Network") || error.message.includes("ECONNREFUSED")) {
            errorType = "networkError";
        }
    }
    const translatedMessage = getTranslatedMessage(errorType, locale);
    // Prefer detailed backend message if available, fallback to translated generic
    const message = detailedMessage || translatedMessage;
    return {
        type: errorType,
        message,
        details,
        originalError: error instanceof AxiosError || error instanceof Error
            ? error
            : new Error(String(error)),
    };
}
/**
 * Get user-friendly error message (translated)
 */
export function getErrorMessage(error, locale = "en") {
    const apiError = parseApiError(error, locale);
    return apiError.message;
}
/**
 * Check if error is of specific type
 */
export function isErrorType(error, type, locale) {
    const apiError = parseApiError(error, locale);
    return apiError.type === type;
}
/**
 * Check if error is authentication-related
 */
export function isAuthError(error) {
    if (error instanceof AxiosError) {
        return error.response?.status === 401 || error.response?.status === 403;
    }
    return false;
}
/**
 * Check if error is validation error
 */
export function isValidationError(error) {
    if (error instanceof AxiosError) {
        return error.response?.status === 400 || error.response?.status === 422;
    }
    return false;
}
/**
 * Check if error is network-related
 */
export function isNetworkError(error) {
    if (error instanceof AxiosError) {
        return !error.response;
    }
    return error instanceof Error && error.message.includes("Network");
}
