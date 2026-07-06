/**
 * USAGE EXAMPLES: Error Handling with Translation Layer
 *
 * All API errors are now automatically translated using the i18n catalog.
 * The error handler maps HTTP status codes to catalog keys:
 *
 * - 401 Unauthorized → catalog.errors.unauthorized
 * - 404 Not Found → catalog.errors.notFound
 * - 400 Bad Request → catalog.errors.badRequest
 * - 409 Conflict → catalog.errors.conflict
 * - 422 Validation Error → catalog.errors.validation
 * - 500+ Server Error → catalog.errors.serverError
 * - Network Error → catalog.errors.networkError
 * - Timeout → catalog.errors.timeout
 */

// Example 1: In a component with direct message access
import api, { getErrorMessage, isValidationError } from "@/lib/api";

export function ExampleComponent() {
  const handleFetch = async () => {
    try {
      const response = await api.get("/users");
    } catch (error: any) {
      // Option A: Use attached userMessage (includes backend detail + fallback)
      console.error(error.userMessage);

      // Option B: Parse and get fresh message
      const message = getErrorMessage(error);
      console.error(message);

      // Option C: Access full error info
      const { type, message: msg, details } = error.apiError;
      console.log(`Error type: ${type}`);
      console.log(`User message: ${msg}`);
      console.log(`Backend details: ${details}`);
    }
  };
}

// Example 2: Type-based error handling
import { isAuthError, isNetworkError } from "@/lib/api";

export function handleApiError(error: any) {
  if (isAuthError(error)) {
    // Handle auth errors (401/403)
    // Note: 401 is auto-handled by interceptor (redirects to login)
    console.error("Auth failed:", error.userMessage);
  } else if (isNetworkError(error)) {
    // Handle network errors
    showNotification("Network error. Check your connection.");
  } else if (isValidationError(error)) {
    // Handle validation errors (400/422)
    // Backend provides field-level details in error.apiError.details
    displayFormErrors(error.apiError.details);
  } else {
    // Generic error handling
    showNotification(error.userMessage);
  }
}

// Example 3: Form submission with error display
import { isValidationError } from "@/lib/api";

export async function submitForm(data: any) {
  try {
    await api.post("/contacts", data);
  } catch (error: any) {
    if (isValidationError(error)) {
      // Handle validation errors from 400/422 responses
      const validationErrors = error.apiError.details;
      // Display field errors in form
      Object.entries(validationErrors).forEach(([field, messages]) => {
        setFieldError(field, messages);
      });
    } else {
      // Show generic error message
      setGlobalError(error.userMessage);
    }
  }
}

// Example 4: React Query / TanStack Query integration
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

export function useCreateUser() {
  return useMutation({
    mutationFn: (data) => api.post("/users", data),
    onError: (error: any) => {
      // error.userMessage is automatically translated
      console.error("Create failed:", error.userMessage);
      // error.apiError.type tells you error category (unauthorized, notFound, etc)
      if (error.apiError?.type === "validation") {
        handleValidationErrors(error.apiError.details);
      }
    },
  });
}

// Example 5: Custom error messages based on context
import { catalogs } from "@/i18n/catalogs";

export function getContextualMessage(error: any, context: string): string {
  const { type, details } = error.apiError;
  const locale = localStorage.getItem("locale") || "en";
  const catalog = catalogs[locale as keyof typeof catalogs];

  switch (context) {
    case "delete":
      if (type === "notFound") {
        return catalog.errors.dataNotFound;
      }
      return catalog.errors.deleteFailed;
    case "create":
      return catalog.errors.createFailed;
    case "update":
      return catalog.errors.updateFailed;
    default:
      return error.userMessage;
  }
}

// Example 6: Logging with structured error info
import { parseApiError } from "@/lib/api";

export function logApiError(error: unknown) {
  const apiError = parseApiError(error);

  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    errorType: apiError.type,
    userMessage: apiError.message,
    details: apiError.details,
    // Don't log full error to avoid PII
  }, null, 2));
}

// Example 7: Toast notifications with appropriate levels
import { toast } from "@/components/ui/toast";
import { isNetworkError } from "@/lib/api";

export function notifyError(error: any) {
  const { type, message } = error.apiError;

  if (type === "networkError" || isNetworkError(error)) {
    toast.warning(message, { duration: 5000 }); // Longer for network issues
  } else if (type === "validation") {
    toast.error(message, { duration: 7000 }); // Longer for validation
  } else if (type === "serverError") {
    toast.error(message, { duration: 4000 });
  } else {
    toast.info(message, { duration: 3000 });
  }
}
