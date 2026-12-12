import type * as React from "react";

type FieldBase = {
  /** The user field it sets, like `company` for better-auth's `user.additionalFields.company`. */
  name: string;
  label: string;
  description?: React.ReactNode;
  /** Must be filled in: a boolean must be checked, like accepting terms. */
  required?: boolean;
  /** Server error codes that belong on this field, like `USERNAME_IS_ALREADY_TAKEN`. */
  errorCodes?: string[];
  /** Shown at sign up. Default `true`; `false` for one users fill in later, in settings. */
  signUp?: boolean;
  /** Editable on the settings' Account tab. Default `true` for `<AuthProvider additionalFields>`. */
  settings?: boolean;
};

export type TextAuthField = FieldBase & {
  type?: "string";
  autoComplete?: string;
  placeholder?: string;
  validate?: (value: string) => string | undefined;
  /** Checked as the user types, after `validate` passes, like whether a username is free. */
  validateAsync?: (value: string) => Promise<string | undefined>;
};

export type NumberAuthField = FieldBase & {
  type: "number";
  min?: number;
  max?: number;
  placeholder?: string;
  validate?: (value: number | undefined) => string | undefined;
};

export type BooleanAuthField = FieldBase & { type: "boolean" };

export type SelectAuthField = FieldBase & {
  type: "select";
  options: readonly { label: string; value: string }[];
  placeholder?: string;
};

/**
 * A calendar date, like a birthday: better-auth's `type: "date"`. In the form it's an ISO date
 * like `"1815-12-10"`; it's sent as a `Date` at midnight UTC.
 */
export type DateAuthField = FieldBase & {
  type: "date";
  /** The earliest date that can be picked, like `"1900-01-01"`. Default: 100 years ago. */
  min?: string;
  /** The latest date that can be picked. Default: 10 years from now. */
  max?: string;
  placeholder?: string;
};

/**
 * A user field beyond name, email and password, like one of better-auth's
 * `user.additionalFields`: text, a number, a checkbox, a choice or a date.
 */
export type AuthField =
  | TextAuthField
  | NumberAuthField
  | BooleanAuthField
  | SelectAuthField
  | DateAuthField;

export type AuthFieldValue = string | number | boolean | undefined;

const isoDate = /^(\d{4})-\d{2}-\d{2}/;

/** What a field starts as: blank text, no number, unchecked, nothing chosen, no date. */
export function emptyFieldValue(field: AuthField): AuthFieldValue {
  if (field.type === "boolean") return false;
  if (field.type === "number" || field.type === "select" || field.type === "date") return undefined;
  return "";
}

/** A stored value, like `user.company`, as the field's form value. */
export function toFieldValue(field: AuthField, value: unknown): AuthFieldValue {
  if (value === null || value === undefined) return emptyFieldValue(field);
  if (field.type === "boolean") return Boolean(value);
  if (field.type === "number") return typeof value === "number" ? value : Number(value);
  if (field.type === "date") return toISODate(value);
  return typeof value === "string" ? value : JSON.stringify(value);
}

/**
 * Trims text and sends a date as a `Date` at midnight UTC, which better-auth stores for a
 * `type: "date"` field; other values go as they are.
 */
export function fromFieldValue(field: AuthField, value: AuthFieldValue): AuthFieldValue | Date {
  if (field.type === "date") {
    return typeof value === "string" && isoDate.test(value)
      ? new Date(`${value.slice(0, 10)}T00:00:00.000Z`)
      : undefined;
  }
  return (field.type ?? "string") === "string" && typeof value === "string" ? value.trim() : value;
}

/**
 * A stored date as an ISO date. better-auth's client hands back a `Date` and the JSON a
 * string, both at midnight UTC for a date this suite saved, so it reads the UTC day.
 */
function toISODate(value: unknown): string | undefined {
  if (typeof value === "string" && isoDate.test(value)) return value.slice(0, 10);
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString().slice(0, 10);
}

const yearStart = (year: number) => `${String(year).padStart(4, "0")}-01-01`;
const yearEnd = (year: number) => `${String(year).padStart(4, "0")}-12-31`;

/**
 * The dates a date field's calendar offers, which are also its year select's years: 100 years
 * back to 10 ahead, widened to take in `value` when it's outside. The field's own `min` and
 * `max` win.
 */
export function dateFieldRange(
  field: DateAuthField,
  value: AuthFieldValue,
  today = new Date(),
): { min: string; max: string } {
  const year = today.getFullYear();
  const match = typeof value === "string" ? isoDate.exec(value) : null;
  const valueYear = match ? Number(match[1]) : undefined;
  return {
    min: field.min ?? yearStart(Math.min(year - 100, valueYear ?? Infinity)),
    max: field.max ?? yearEnd(Math.max(year + 10, valueYear ?? -Infinity)),
  };
}
