import { useCallback } from "react";
import * as React from "react";
import {
  parseApiError,
  getErrorMessage,
  isAuthError,
  isValidationError,
  isNetworkError,
  type ErrorType,
} from "@/lib/errors";

/**
 * Hook for handling API errors with translation support
 */
export function useApiError() {
  const locale = localStorage.getItem("locale") || "en";

  const parseError = useCallback(
    (error: unknown) => {
      return parseApiError(error, locale);
    },
    [locale]
  );

  const getUserMessage = useCallback(
    (error: unknown): string => {
      const apiError = error as any;
      // Prefer pre-parsed error message from interceptor
      if (apiError?.userMessage) {
        return apiError.userMessage;
      }
      return getErrorMessage(error, locale);
    },
    [locale]
  );

  const isAuthenticationError = useCallback((error: unknown): boolean => {
    return isAuthError(error);
  }, []);

  const isValidation = useCallback((error: unknown): boolean => {
    return isValidationError(error);
  }, []);

  const isNetworkErrorType = useCallback((error: unknown): boolean => {
    return isNetworkError(error);
  }, []);

  const getValidationErrors = useCallback(
    (error: unknown): Record<string, string[]> | null => {
      if (!isValidationError(error)) {
        return null;
      }

      const apiError = error as any;
      const details = apiError.apiError?.details || {};

      // Normalize validation errors to Record<string, string[]>
      const normalized: Record<string, string[]> = {};

      for (const [key, value] of Object.entries(details)) {
        if (Array.isArray(value)) {
          normalized[key] = value.map(String);
        } else if (typeof value === "string") {
          normalized[key] = [value];
        } else {
          normalized[key] = [String(value)];
        }
      }

      return normalized;
    },
    []
  );

  const getErrorType = useCallback(
    (error: unknown): ErrorType => {
      const apiError = error as any;
      return apiError.apiError?.type || "unknown";
    },
    []
  );

  return {
    parseError,
    getUserMessage,
    isAuthenticationError,
    isValidation,
    isNetworkErrorType,
    getValidationErrors,
    getErrorType,
  };
}

/**
 * Hook for managing error state in components
 */
export function useErrorState() {
  const [error, setError] = React.useState<any | null>(null);
  const { getUserMessage, getValidationErrors } = useApiError();

  const handleError = useCallback((error: unknown) => {
    setError(error);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const errorMessage = error ? getUserMessage(error) : "";
  const validationErrors = error ? getValidationErrors(error) : null;

  return {
    error,
    errorMessage,
    validationErrors,
    handleError,
    clearError,
    hasError: !!error,
  };
}
