// ─── Client Validations ─────────────────────────────────────────────────────────

/** Validates Spanish NIF/CIF format */
export function validateTaxId(value: string): string | null {
  if (!value.trim()) return "El NIF/CIF es obligatorio";
  const cleaned = value.trim().toUpperCase();
  // NIF: 8 digits + letter OR letter + 7 digits + letter (CIF)
  const nifRegex = /^\d{8}[A-Z]$/;
  const nieRegex = /^[XYZ]\d{7}[A-Z]$/;
  const cifRegex = /^[ABCDEFGHJKLMNPQRSUVW]\d{7}[0-9A-J]$/;
  if (!nifRegex.test(cleaned) && !nieRegex.test(cleaned) && !cifRegex.test(cleaned)) {
    return "Formato invalido. Usa NIF (12345678A), NIE (X1234567A) o CIF (A1234567B)";
  }
  return null;
}

/** Validates email format */
export function validateEmail(value: string): string | null {
  if (!value.trim()) return null; // email is optional
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(value.trim())) return "Formato de email invalido";
  return null;
}

/** Validates Spanish phone format */
export function validatePhone(value: string): string | null {
  if (!value.trim()) return null; // phone is optional
  const cleaned = value.replace(/[\s\-().+]/g, "");
  // Spanish phone: 9 digits starting with 6,7,8,9 or with country code 34
  if (!/^(34)?\d{9}$/.test(cleaned)) return "Formato de telefono invalido (9 digitos)";
  return null;
}

/** Validates minimum string length */
export function validateMinLength(value: string, min: number, fieldName: string): string | null {
  if (value.trim().length < min) return `${fieldName} debe tener al menos ${min} caracteres`;
  return null;
}

// ─── Numeric Validations ────────────────────────────────────────────────────────

/** Validates that a numeric value is positive */
export function validatePositive(value: string, fieldName: string): string | null {
  const num = parseFloat(value);
  if (isNaN(num) || num <= 0) return `${fieldName} debe ser mayor que 0`;
  return null;
}

/** Validates amount does not exceed maximum */
export function validateMaxAmount(value: string, max: number, fieldName: string): string | null {
  const num = parseFloat(value);
  if (isNaN(num)) return null;
  if (num > max) return `${fieldName} no puede superar ${max.toFixed(2)}`;
  return null;
}

// ─── Date Validations ───────────────────────────────────────────────────────────

/** Validates that end date is after start date */
export function validateDateRange(startDate: string, endDate: string): string | null {
  if (!startDate || !endDate) return null;
  if (new Date(endDate) <= new Date(startDate)) return "La fecha de fin debe ser posterior a la de inicio";
  return null;
}

// ─── State Transition Validations ───────────────────────────────────────────────

/** Validates opportunity state transitions */
export function validateOppTransition(currentStatus: string, newStatus: string): string | null {
  // Cannot go from CLOSED states back to LEAD
  if ((currentStatus === "CLOSED_WON" || currentStatus === "CLOSED_LOST") && newStatus === "LEAD") {
    return "No se puede reabrir una oportunidad cerrada como Lead. Usa 'Duplicar' para crear una nueva.";
  }
  return null;
}

// ─── Validation Helper ──────────────────────────────────────────────────────────

/** Inline validation message component helper - returns error string or null */
export function getFieldErrors(errors: Record<string, string | null>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    if (value) result[key] = value;
  }
  return result;
}
