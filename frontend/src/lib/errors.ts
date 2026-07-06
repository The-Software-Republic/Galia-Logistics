import { AxiosError } from "axios";
import { catalogs } from "@/i18n/catalogs";

export type ErrorType =
  | "unauthorized"
  | "forbidden"
  | "notFound"
  | "badRequest"
  | "conflict"
  | "validation"
  | "serverError"
  | "networkError"
  | "timeout"
  | "unknown";

export interface ApiErrorInfo {
  type: ErrorType;
  message: string;
  details: unknown;
  originalError: AxiosError | Error;
}

/**
 * Get catalog error key for HTTP status code
 */
function getErrorTypeFromStatus(status?: number): ErrorType {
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
export function extractDetailedMessage(data: unknown): string | null {
  if (!data) return null;

  // Direct string message
  if (typeof data === "string") return data;

  // Django REST framework detail field
  if (typeof data === "object" && "detail" in data) {
    const detail = (data as Record<string, unknown>).detail;
    if (typeof detail === "string") return detail;
  }

  // Validation errors (field: [messages])
  if (typeof data === "object") {
    const messages: string[] = [];
    for (const [key, value] of Object.entries(data as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        messages.push(...value.map((v) => String(v)));
      } else if (typeof value === "string") {
        messages.push(`${key}: ${value}`);
      } else if (typeof value === "object") {
        messages.push(`${key}: ${JSON.stringify(value)}`);
      } else {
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
function getTranslatedMessage(
  errorType: ErrorType,
  locale: string = "en"
): string {
  const catalog = catalogs[locale as keyof typeof catalogs] || catalogs.en;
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
export function parseApiError(
  error: unknown,
  locale: string = "en"
): ApiErrorInfo {
  let errorType: ErrorType = "unknown";
  let details: unknown = null;
  let detailedMessage: string | null = null;

  if (error instanceof AxiosError) {
    const status = error.response?.status;
    errorType = getErrorTypeFromStatus(status);
    details = error.response?.data;
    detailedMessage = extractDetailedMessage(details);

    // Check for timeout
    if (error.code === "ECONNABORTED") {
      errorType = "timeout";
    }
  } else if (error instanceof Error) {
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
export function getErrorMessage(error: unknown, locale: string = "en"): string {
  const apiError = parseApiError(error, locale);
  return apiError.message;
}

/**
 * Check if error is of specific type
 */
export function isErrorType(
  error: unknown,
  type: ErrorType,
  locale?: string
): boolean {
  const apiError = parseApiError(error, locale);
  return apiError.type === type;
}

/**
 * Check if error is authentication-related
 */
export function isAuthError(error: unknown): boolean {
  if (error instanceof AxiosError) {
    return error.response?.status === 401 || error.response?.status === 403;
  }
  return false;
}

/**
 * Check if error is validation error
 */
export function isValidationError(error: unknown): boolean {
  if (error instanceof AxiosError) {
    return error.response?.status === 400 || error.response?.status === 422;
  }
  return false;
}

/**
 * Check if error is network-related
 */
export function isNetworkError(error: unknown): boolean {
  if (error instanceof AxiosError) {
    return !error.response;
  }
  return error instanceof Error && error.message.includes("Network");
}
