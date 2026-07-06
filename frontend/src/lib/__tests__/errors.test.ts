import { AxiosError } from "axios";
import {
  parseApiError,
  getErrorMessage,
  isAuthError,
  isValidationError,
  isNetworkError,
  extractDetailedMessage,
  type ApiErrorInfo,
  type ErrorType,
} from "../errors";
import { catalogs } from "@/i18n/catalogs";

describe("Error Handling Translation Layer", () => {
  describe("parseApiError", () => {
    it("should handle 401 unauthorized error", () => {
      const error = new AxiosError("Unauthorized", "401", {}, {}, {
        status: 401,
        statusText: "Unauthorized",
        data: { detail: "Token expired" },
        headers: {},
        config: {} as any,
      });

      const result = parseApiError(error, "en");

      expect(result.type).toBe("unauthorized");
      expect(result.message).toBe("Token expired");
      expect(result.details).toEqual({ detail: "Token expired" });
    });

    it("should handle 404 not found error", () => {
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

    it("should handle 400 bad request error", () => {
      const error = new AxiosError("Bad Request", "400", {}, {}, {
        status: 400,
        statusText: "Bad Request",
        data: { field: "Invalid value" },
        headers: {},
        config: {} as any,
      });

      const result = parseApiError(error, "en");

      expect(result.type).toBe("badRequest");
    });

    it("should handle 422 validation error", () => {
      const error = new AxiosError("Unprocessable Entity", "422", {}, {}, {
        status: 422,
        statusText: "Unprocessable Entity",
        data: { email: ["Invalid email format"] },
        headers: {},
        config: {} as any,
      });

      const result = parseApiError(error, "en");

      expect(result.type).toBe("validation");
    });

    it("should handle 409 conflict error", () => {
      const error = new AxiosError("Conflict", "409", {}, {}, {
        status: 409,
        statusText: "Conflict",
        data: { detail: "Record already exists" },
        headers: {},
        config: {} as any,
      });

      const result = parseApiError(error, "en");

      expect(result.type).toBe("conflict");
    });

    it("should handle 500+ server errors", () => {
      [500, 502, 503, 504].forEach((status) => {
        const error = new AxiosError("Server Error", String(status), {}, {}, {
          status,
          statusText: "Server Error",
          data: {},
          headers: {},
          config: {} as any,
        });

        const result = parseApiError(error, "en");
        expect(result.type).toBe("serverError");
      });
    });

    it("should detect timeout errors", () => {
      const error = new AxiosError("Timeout", "ECONNABORTED", {}, {}, {
        status: undefined,
        statusText: "",
        data: {},
        headers: {},
        config: {} as any,
      });
      error.code = "ECONNABORTED";

      const result = parseApiError(error, "en");

      expect(result.type).toBe("timeout");
    });

    it("should handle network errors gracefully", () => {
      const error = new Error("Network error");
      const result = parseApiError(error, "en");

      expect(result.type).toBe("networkError");
    });

    it("should fallback to generic translated message", () => {
      const error = new AxiosError("Unknown", "999", {}, {}, {
        status: 999,
        statusText: "Unknown",
        data: {},
        headers: {},
        config: {} as any,
      });

      const result = parseApiError(error, "en");

      expect(result.type).toBe("unknown");
      expect(result.message).toBeDefined();
    });

    it("should support multiple locales", () => {
      const error = new AxiosError("Unauthorized", "401", {}, {}, {
        status: 401,
        statusText: "Unauthorized",
        data: {},
        headers: {},
        config: {} as any,
      });

      const enResult = parseApiError(error, "en");
      const esResult = parseApiError(error, "es");

      expect(enResult.type).toBe("unauthorized");
      expect(esResult.type).toBe("unauthorized");
      // Messages should be different per locale (if translation exists)
      // This is a sanity check that locale parameter is used
    });
  });

  describe("extractDetailedMessage", () => {
    it("should extract string message directly", () => {
      const message = extractDetailedMessage("Something went wrong");
      expect(message).toBe("Something went wrong");
    });

    it("should extract detail field from Django REST response", () => {
      const data = { detail: "Invalid credentials" };
      const message = extractDetailedMessage(data);
      expect(message).toBe("Invalid credentials");
    });

    it("should extract validation errors from field arrays", () => {
      const data = {
        email: ["Invalid email format"],
        password: ["Password is too short"],
      };
      const message = extractDetailedMessage(data);

      expect(message).toContain("Invalid email format");
      expect(message).toContain("Password is too short");
    });

    it("should handle nested object errors", () => {
      const data = {
        address: { street: ["Invalid street"] },
      };
      const message = extractDetailedMessage(data);

      expect(message).toBeDefined();
      expect(message).toContain("address");
    });

    it("should return null for empty data", () => {
      expect(extractDetailedMessage(null)).toBeNull();
      expect(extractDetailedMessage(undefined)).toBeNull();
      expect(extractDetailedMessage({})).toBeNull();
    });
  });

  describe("getErrorMessage", () => {
    it("should return translated message for known error types", () => {
      const error = new AxiosError("Unauthorized", "401", {}, {}, {
        status: 401,
        statusText: "Unauthorized",
        data: {},
        headers: {},
        config: {} as any,
      });

      const message = getErrorMessage(error, "en");
      const catalog = catalogs.en;

      expect(message).toBe(catalog.errors.unauthorized);
    });

    it("should use detailed backend message when available", () => {
      const error = new AxiosError("Bad Request", "400", {}, {}, {
        status: 400,
        statusText: "Bad Request",
        data: { email: ["Email already exists"] },
        headers: {},
        config: {} as any,
      });

      const message = getErrorMessage(error, "en");

      expect(message).toContain("Email already exists");
    });
  });

  describe("Type guards", () => {
    it("isAuthError should detect 401/403", () => {
      const error401 = new AxiosError("Unauthorized", "401", {}, {}, {
        status: 401,
        statusText: "Unauthorized",
        data: {},
        headers: {},
        config: {} as any,
      });

      const error403 = new AxiosError("Forbidden", "403", {}, {}, {
        status: 403,
        statusText: "Forbidden",
        data: {},
        headers: {},
        config: {} as any,
      });

      expect(isAuthError(error401)).toBe(true);
      expect(isAuthError(error403)).toBe(true);

      const error404 = new AxiosError("Not Found", "404", {}, {}, {
        status: 404,
        statusText: "Not Found",
        data: {},
        headers: {},
        config: {} as any,
      });

      expect(isAuthError(error404)).toBe(false);
    });

    it("isValidationError should detect 400/422", () => {
      const error400 = new AxiosError("Bad Request", "400", {}, {}, {
        status: 400,
        statusText: "Bad Request",
        data: {},
        headers: {},
        config: {} as any,
      });

      const error422 = new AxiosError("Unprocessable Entity", "422", {}, {}, {
        status: 422,
        statusText: "Unprocessable Entity",
        data: {},
        headers: {},
        config: {} as any,
      });

      expect(isValidationError(error400)).toBe(true);
      expect(isValidationError(error422)).toBe(true);

      const error500 = new AxiosError("Server Error", "500", {}, {}, {
        status: 500,
        statusText: "Server Error",
        data: {},
        headers: {},
        config: {} as any,
      });

      expect(isValidationError(error500)).toBe(false);
    });

    it("isNetworkError should detect no-response errors", () => {
      const error = new AxiosError("Network Error", "ECONNREFUSED");

      expect(isNetworkError(error)).toBe(true);

      const errorWithResponse = new AxiosError("Not Found", "404", {}, {}, {
        status: 404,
        statusText: "Not Found",
        data: {},
        headers: {},
        config: {} as any,
      });

      expect(isNetworkError(errorWithResponse)).toBe(false);
    });
  });

  describe("Error info structure", () => {
    it("should return complete ApiErrorInfo structure", () => {
      const error = new AxiosError("Bad Request", "400", {}, {}, {
        status: 400,
        statusText: "Bad Request",
        data: { field: "error" },
        headers: {},
        config: {} as any,
      });

      const result = parseApiError(error, "en");

      expect(result).toHaveProperty("type");
      expect(result).toHaveProperty("message");
      expect(result).toHaveProperty("details");
      expect(result).toHaveProperty("originalError");

      expect(typeof result.type).toBe("string");
      expect(typeof result.message).toBe("string");
      expect(result.originalError).toBeDefined();
    });
  });
});
