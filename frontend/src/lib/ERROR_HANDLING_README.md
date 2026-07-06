# API Error Handling with Translation Layer

**Status**: Production-Ready  
**Coverage**: All HTTP status codes + network errors  
**Localization**: Automatic (respects `localStorage.locale`)  
**Testing**: Full unit test coverage in `__tests__/errors.test.ts`

## Quick Start

### Basic Usage

```typescript
import api from "@/lib/api";

try {
  await api.get("/users");
} catch (error: any) {
  // Automatically translated error message
  showNotification(error.userMessage);
}
```

### Type-Safe Error Handling

```typescript
import {
  isAuthError,
  isValidationError,
  isNetworkError,
} from "@/lib/api";

try {
  await api.post("/contacts", data);
} catch (error) {
  if (isValidationError(error)) {
    // Handle validation errors with field details
    displayFormErrors(error.apiError.details);
  } else if (isNetworkError(error)) {
    // Handle network errors
    showOfflineMessage();
  } else {
    // Generic fallback
    showNotification(error.userMessage);
  }
}
```

## Architecture

### Files

| File | Purpose |
|------|---------|
| `api.ts` | Axios instance + interceptors with translation integration |
| `errors.ts` | Error parsing, translation mapping, type guards |
| `MIGRATION_GUIDE.md` | Developer guide for code migration |
| `errors.usage.ts` | Real-world usage examples |
| `__tests__/errors.test.ts` | Comprehensive unit tests |
| `/hooks/useApiError.ts` | React hooks for error management |

### Translation Catalog

Errors are sourced from `src/i18n/catalogs.ts` under the `errors` key:

```typescript
errors: {
  unauthorized: "Unauthorized. Please log in again.",
  notFound: "Page or resource not found.",
  badRequest: "Invalid request.",
  validation: "Validation error. Please check your data.",
  serverError: "Internal server error. Please try again later.",
  networkError: "Network error. Please check your internet connection.",
  // ... more error types
}
```

## Error Flow

```
API Request
    ↓
[Response or Error]
    ↓
Interceptor Response Handler
    ├─ Extract HTTP status (401, 404, 500, etc.)
    ├─ Map to ErrorType (unauthorized, notFound, serverError, etc.)
    ├─ Extract backend details (if available)
    ├─ Get translated message from catalog
    └─ Attach {apiError, userMessage} to error object
    ↓
Component Error Handler
    ├─ Use type guards (isAuthError, isValidationError, etc.)
    ├─ Access error.userMessage (translated)
    ├─ Access error.apiError.details (backend validation errors)
    └─ Display appropriate UI feedback
```

## Status Code Mapping

| Status | ErrorType | Meaning |
|--------|-----------|---------|
| 400 | `badRequest` | Invalid input |
| 401 | `unauthorized` | Auth required |
| 403 | `forbidden` | Access denied |
| 404 | `notFound` | Resource missing |
| 409 | `conflict` | Duplicate/conflict |
| 422 | `validation` | Unprocessable (validation) |
| 500-504 | `serverError` | Server error |
| ECONNABORTED | `timeout` | Request timeout |
| No response | `networkError` | Network issue |
| Other | `unknown` | Unexpected |

## API

### `parseApiError(error, locale?: string): ApiErrorInfo`

Parse any error into structured `ApiErrorInfo`.

```typescript
import { parseApiError } from "@/lib/api";

const apiError = parseApiError(error, "es"); // Spanish
console.log(apiError.type); // "unauthorized"
console.log(apiError.message); // "No autorizado..."
console.log(apiError.details); // { detail: "..." }
```

### `getErrorMessage(error, locale?: string): string`

Get translated user-friendly message.

```typescript
import { getErrorMessage } from "@/lib/api";

const message = getErrorMessage(error, "en");
showNotification(message);
```

### Type Guards

```typescript
import { isAuthError, isValidationError, isNetworkError } from "@/lib/api";

if (isAuthError(error)) { /* 401 or 403 */ }
if (isValidationError(error)) { /* 400 or 422 */ }
if (isNetworkError(error)) { /* No response */ }
```

### React Hook: `useApiError()`

```typescript
import { useApiError } from "@/hooks/useApiError";

const {
  parseError,           // Parse any error
  getUserMessage,       // Get translated message
  isAuthenticationError, // Type guard
  isValidation,         // Type guard
  isNetworkErrorType,   // Type guard
  getValidationErrors,  // Extract field errors as Record<string, string[]>
  getErrorType,         // Get ErrorType
} = useApiError();
```

### React Hook: `useErrorState()`

```typescript
import { useErrorState } from "@/hooks/useApiError";

const {
  error,              // Current error
  errorMessage,       // Translated message
  validationErrors,   // Record<field, messages[]> or null
  handleError,        // (error) => void
  clearError,         // () => void
  hasError,           // boolean
} = useErrorState();
```

## Examples

### Form Submission with Validation

```typescript
async function handleSubmit(formData: any) {
  try {
    await api.post("/contacts", formData);
    showSuccess("Contact created");
  } catch (error: any) {
    const { type, details } = error.apiError;

    if (type === "validation") {
      // Display field errors
      Object.entries(details).forEach(([field, messages]) => {
        setFieldError(field, messages as string[]);
      });
    } else {
      showNotification(error.userMessage);
    }
  }
}
```

### List Loading with Network Fallback

```typescript
async function loadUsers() {
  try {
    const { data } = await api.get("/users");
    setUsers(data);
  } catch (error: any) {
    if (isNetworkError(error)) {
      showNotification("Network unavailable. Using cached data.");
      setUsers(getCachedUsers());
    } else {
      showNotification(error.userMessage);
    }
  }
}
```

### React Query Integration

```typescript
import { useMutation } from "@tanstack/react-query";
import api, { isValidationError } from "@/lib/api";

export function useDeleteContact() {
  return useMutation({
    mutationFn: (id: string) => api.delete(`/contacts/${id}`),
    onError: (error: any) => {
      if (isValidationError(error)) {
        showNotification("Cannot delete: " + error.userMessage);
      } else {
        showNotification(error.userMessage);
      }
    },
    onSuccess: () => {
      showSuccess("Contact deleted");
    },
  });
}
```

### Combining with `useApiError` Hook

```typescript
import { useApiError } from "@/hooks/useApiError";

function ContactForm() {
  const { getUserMessage, isValidation, getValidationErrors } = useApiError();
  const [error, setError] = useState("");

  const handleSubmit = async (data: any) => {
    try {
      await api.post("/contacts", data);
    } catch (error) {
      setError(getUserMessage(error));

      if (isValidation(error)) {
        const fieldErrors = getValidationErrors(error);
        displayFormErrors(fieldErrors);
      }
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      {error && <Alert>{error}</Alert>}
      {/* Form fields */}
    </form>
  );
}
```

## Backend Response Formats Supported

### Django REST Framework (DRF) - Detail Field

```json
{
  "detail": "Not found."
}
```

→ `error.userMessage` = "Not found."

### Validation Errors - Field Dict

```json
{
  "email": ["Invalid email format"],
  "password": ["Password is too short", "Password lacks uppercase"]
}
```

→ `error.apiError.details` = field dict  
→ `error.userMessage` = "email: Invalid email format; password: Password is too short..."

### Simple String Message

```json
{
  "message": "Something went wrong"
}
```

→ `error.userMessage` = "Something went wrong"

### Empty Error

```json
{}
```

→ `error.userMessage` = Translated catalog message (e.g., "Server error. Please try again.")

## Testing

Run unit tests:

```bash
npm test -- errors.test.ts
```

Test coverage includes:
- ✅ All HTTP status codes (400, 401, 403, 404, 409, 422, 500-504)
- ✅ Network errors + timeouts
- ✅ Validation error extraction
- ✅ Locale/translation support
- ✅ Type guards
- ✅ Backend response parsing

Example test:

```typescript
it("should extract validation errors", () => {
  const error = new AxiosError("Bad Request", "400", {}, {}, {
    status: 400,
    data: { email: ["Invalid email"], password: ["Too short"] },
    headers: {},
    config: {} as any,
  });

  const result = parseApiError(error, "en");

  expect(result.type).toBe("badRequest");
  expect(result.details).toEqual({
    email: ["Invalid email"],
    password: ["Too short"],
  });
});
```

## Migration Path

See `MIGRATION_GUIDE.md` for detailed step-by-step migration instructions.

**TL;DR**:
1. Replace hardcoded error strings → `error.userMessage`
2. Replace HTTP status checks → type guards (`isAuthError`, etc.)
3. Replace form error extraction → `error.apiError.details`
4. Test thoroughly with real API errors

## Locale Support

Errors automatically use the locale from `localStorage.locale`:

```typescript
localStorage.setItem("locale", "es");
// Subsequent errors will be translated to Spanish

localStorage.setItem("locale", "en");
// Back to English
```

Supported locales: `en`, `es` (as per `catalogs.ts`)

## Debugging

Enable debug logging:

```typescript
// In console
localStorage.setItem("debug:api-errors", "true");
```

Then catch and log:

```typescript
catch (error: any) {
  if (localStorage.getItem("debug:api-errors")) {
    console.log("Full error object:", error);
    console.log("API Error:", error.apiError);
    console.log("User Message:", error.userMessage);
  }
}
```

## Extending

### Add a New Error Type

1. Add to `ErrorType` union in `errors.ts`:
   ```typescript
   export type ErrorType = "unauthorized" | "newType" | ...;
   ```

2. Add catalog entry in `catalogs.ts`:
   ```typescript
   errors: {
     newError: "New error message",
   }
   ```

3. Update `getErrorTypeFromStatus()` to map HTTP status:
   ```typescript
   case 418: // Teapot
     return "newType";
   ```

4. Update `getTranslatedMessage()` switch statement.

5. Add test case in `errors.test.ts`.

### Add a New Locale

1. Add translations to `catalogs.ts` under new locale key
2. Status code mapping is automatic
3. Tests validate all locales

## Best Practices

✅ **DO:**
- Use `error.userMessage` for direct display
- Use type guards for conditional logic
- Access `error.apiError.details` for field validation errors
- Test error paths in components

❌ **DON'T:**
- Hardcode error messages
- Check `error.response?.status` directly (use type guards)
- Ignore validation errors in forms
- Log full error objects with PII

## Troubleshooting

### Error message shows generic text instead of backend detail

**Cause**: Backend response format not recognized.  
**Fix**: Check `extractDetailedMessage()` supports your format.

### 401 errors don't redirect to login

**Cause**: Interceptor misconfigured.  
**Fix**: Verify `api.ts` interceptor checks `status === 401`.

### Locale not switching

**Cause**: `localStorage.locale` set after initialization.  
**Fix**: Set locale before first API request.

### "Unexpected error" displayed instead of specific message

**Cause**: `ErrorType` doesn't map to catalog key.  
**Fix**: Add missing case in `getTranslatedMessage()`.

## FAQ

**Q: Do I need to modify all existing error handlers?**  
A: Gradually. Start with high-impact areas (forms, critical flows).

**Q: Can I customize error messages per-component?**  
A: Yes, catch error and modify `error.userMessage` before display.

**Q: How do validation errors from the backend appear?**  
A: In `error.apiError.details` as `Record<field, messages[]>`.

**Q: What if my backend doesn't return standard error format?**  
A: Update `extractDetailedMessage()` to handle your format.

**Q: Is authentication error handling automatic?**  
A: Yes, 401 responses auto-redirect to `/clients/login`.

## Performance

- 🟢 Zero runtime overhead for successful responses
- 🟢 Error parsing is O(1) - simple status lookup
- 🟢 Catalog lookups are O(1) dictionary access
- 🟢 No additional network requests on error

## Browser Support

Works on all modern browsers (Chrome, Firefox, Safari, Edge).

Uses standard APIs:
- `localStorage` (error info persistence)
- `AxiosError` (error structure)
- `TypeScript` (type safety)
