# API Error Handling Migration Guide

This guide explains how to migrate from hardcoded error strings to the new translation layer.

## Overview

All API errors are now automatically translated using the i18n catalog. The error handler maps HTTP status codes to catalog keys, providing consistent, multilingual error messages throughout the app.

## Key Status Code Mappings

| HTTP Status | Error Type | Catalog Key |
|---|---|---|
| 401 | Unauthorized | `catalog.errors.unauthorized` |
| 403 | Forbidden | `catalog.errors.forbidden` |
| 404 | Not Found | `catalog.errors.notFound` |
| 400 | Bad Request | `catalog.errors.badRequest` |
| 409 | Conflict | `catalog.errors.conflict` |
| 422 | Validation Error | `catalog.errors.validation` |
| 500-504 | Server Error | `catalog.errors.serverError` |
| Network | Network Error | `catalog.errors.networkError` |
| Timeout | Timeout | `catalog.errors.timeout` |

## Before: Hardcoded Error Strings

```typescript
// ❌ OLD: Error messages hardcoded
try {
  const response = await api.get("/users");
} catch (error) {
  if (error.response?.status === 401) {
    alert("Unauthorized. Please log in again.");
  } else if (error.response?.status === 404) {
    alert("Page or resource not found.");
  } else {
    alert("An error occurred. Please try again.");
  }
}
```

## After: Using Translation Layer

### Option 1: Simple Message Display (Recommended)

```typescript
// ✅ NEW: Translated messages, no hardcoding
try {
  const response = await api.get("/users");
} catch (error: any) {
  // error.userMessage is automatically translated
  showNotification(error.userMessage);
}
```

The interceptor automatically attaches:
- `error.userMessage` - User-friendly translated message (including backend details if available)
- `error.apiError` - Structured error info with type, message, and details

### Option 2: Type-Based Error Handling

```typescript
import { isAuthError, isNetworkError, isValidationError } from "@/lib/api";

try {
  const response = await api.get("/users");
} catch (error: any) {
  if (isAuthError(error)) {
    // Handle auth errors (401/403)
    // Note: 401 is auto-handled by interceptor
    redirect("/login");
  } else if (isNetworkError(error)) {
    // Handle network errors
    showNotification("Check your internet connection");
  } else if (isValidationError(error)) {
    // Handle validation errors with field details
    displayFormErrors(error.apiError.details);
  } else {
    // Generic error
    showNotification(error.userMessage);
  }
}
```

### Option 3: Accessing Structured Error Info

```typescript
try {
  const response = await api.post("/contacts", formData);
} catch (error: any) {
  const { type, message, details } = error.apiError;

  console.log(`Error Type: ${type}`);
  console.log(`User Message: ${message}`);
  console.log(`Backend Details: ${details}`);

  // Handle different error types
  switch (type) {
    case "validation":
      // Display field-level errors
      Object.entries(details).forEach(([field, messages]) => {
        setFieldError(field, messages);
      });
      break;
    case "conflict":
      showNotification("This record already exists");
      break;
    default:
      showNotification(message);
  }
}
```

### Option 4: Using React Hook

```typescript
import { useApiError } from "@/hooks/useApiError";

export function MyComponent() {
  const {
    getUserMessage,
    isValidation,
    getValidationErrors,
    getErrorType,
  } = useApiError();

  const handleSubmit = async (data: any) => {
    try {
      await api.post("/items", data);
    } catch (error) {
      if (isValidation(error)) {
        const errors = getValidationErrors(error);
        // Display validation errors in form
        displayFormErrors(errors);
      } else {
        // Show generic error
        showNotification(getUserMessage(error));
      }
    }
  };

  return <form onSubmit={handleSubmit}>{/* ... */}</form>;
}
```

## Migration Checklist

### For Existing Error Handlers:

1. **Remove hardcoded error strings**
   ```typescript
   // ❌ DELETE
   if (status === 401) {
     alert("Unauthorized. Please log in again.");
   }
   ```

2. **Use `error.userMessage`**
   ```typescript
   // ✅ ADD
   showNotification(error.userMessage);
   ```

3. **For validation errors, access `error.apiError.details`**
   ```typescript
   // ✅ ADD
   if (isValidationError(error)) {
     const validationErrors = error.apiError.details;
     displayFormErrors(validationErrors);
   }
   ```

4. **For type-based handling, use type guards**
   ```typescript
   // ✅ ADD
   import { isAuthError, isNetworkError, isValidationError } from "@/lib/api";
   ```

### For React Query / TanStack Query:

```typescript
import { useMutation } from "@tanstack/react-query";
import api from "@/lib/api";

export function useCreateItem() {
  return useMutation({
    mutationFn: (data) => api.post("/items", data),
    onError: (error: any) => {
      // error.userMessage is automatically translated
      toast.error(error.userMessage);
    },
  });
}
```

### For Async/Await Patterns:

```typescript
// ❌ OLD
const response = await api.get("/users").catch((error) => {
  console.error("Failed to load users");
  return null;
});

// ✅ NEW
const response = await api.get("/users").catch((error: any) => {
  console.error("Failed to load users:", error.userMessage);
  return null;
});
```

## Available Error Types

Type-check errors using the `ErrorType` type:

```typescript
import type { ErrorType } from "@/lib/api";

function handleErrorByType(errorType: ErrorType) {
  switch (errorType) {
    case "unauthorized": // 401
      // Handle auth
      break;
    case "forbidden": // 403
      // Handle permission
      break;
    case "notFound": // 404
      // Handle missing resource
      break;
    case "badRequest": // 400
      // Handle invalid input
      break;
    case "conflict": // 409
      // Handle duplicate
      break;
    case "validation": // 422
      // Handle validation
      break;
    case "serverError": // 500+
      // Handle server error
      break;
    case "networkError":
      // Handle network
      break;
    case "timeout":
      // Handle timeout
      break;
    case "unknown":
      // Handle unknown
      break;
  }
}
```

## Localization

Errors are automatically translated based on `localStorage.locale`:

```typescript
// Errors will be translated to Spanish
localStorage.setItem("locale", "es");

// Subsequent API errors will use Spanish translations
```

## Testing

Unit tests for error parsing are in `src/lib/__tests__/errors.test.ts`:

```bash
npm test -- errors.test.ts
```

Example test:

```typescript
import { parseApiError } from "@/lib/errors";

it("should handle 404 errors", () => {
  const error = new AxiosError("Not Found", "404", {}, {}, {
    status: 404,
    statusText: "Not Found",
    data: {},
    headers: {},
    config: {} as any,
  });

  const result = parseApiError(error, "en");

  expect(result.type).toBe("notFound");
  expect(result.message).toContain("not found");
});
```

## Backend Error Response Examples

### Validation Error (400/422)

```json
{
  "email": ["Invalid email format"],
  "password": ["Password is too short"]
}
```

Result:
- `error.userMessage`: "email: Invalid email format; password: Password is too short"
- `error.apiError.details`: `{ email: [...], password: [...] }`

### Detail Field (DRF Standard)

```json
{
  "detail": "Invalid credentials"
}
```

Result:
- `error.userMessage`: "Invalid credentials"

### Simple String

```json
{
  "message": "Something went wrong"
}
```

Result:
- `error.userMessage`: "Something went wrong"

## FAQ

**Q: Will hardcoded error strings break?**
A: No, they'll still work but won't be translated. Replace them gradually.

**Q: How do I add custom error messages?**
A: Add new error types to `catalogs.ts` under `errors` section, then update `getErrorTypeFromStatus()` and switch statements as needed.

**Q: Can I override error messages per-request?**
A: Yes, catch the error and modify `error.userMessage` before displaying.

**Q: How are backend validation errors displayed?**
A: They're included in `error.apiError.details` as a dictionary. Use `isValidationError(error)` to check and `getValidationErrors(error)` to normalize them.

**Q: What about 401 redirects?**
A: Handled automatically by the interceptor (redirects to `/clients/login`).

## Implementation Checklist for Team

- [ ] Replace all `alert()` with `showNotification(error.userMessage)`
- [ ] Replace all hardcoded HTTP status checks with type guards
- [ ] Update form error handling to use `error.apiError.details`
- [ ] Add error-specific UI handling (toast level, duration, etc.)
- [ ] Test each updated component with real API errors
- [ ] Run unit tests: `npm test -- errors.test.ts`
- [ ] Update team documentation
- [ ] Review PR for hardcoded error strings
