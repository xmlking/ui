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
 * A user field beyond name, email and password, like one of better-auth's
 * `user.additionalFields`: text, a number, a checkbox or a choice.
 */
export type AuthField = TextAuthField | NumberAuthField | BooleanAuthField | SelectAuthField;

export type AuthFieldValue = string | number | boolean | undefined;

/** What a field starts as: blank text, no number, unchecked, nothing chosen. */
export function emptyFieldValue(field: AuthField): AuthFieldValue {
  if (field.type === "boolean") return false;
  if (field.type === "number" || field.type === "select") return undefined;
  return "";
}

/** A stored value, like `user.company`, as the field's form value. */
export function toFieldValue(field: AuthField, value: unknown): AuthFieldValue {
  if (value === null || value === undefined) return emptyFieldValue(field);
  if (field.type === "boolean") return Boolean(value);
  if (field.type === "number") return typeof value === "number" ? value : Number(value);
  return typeof value === "string" ? value : JSON.stringify(value);
}

/** Trims text; other values go as they are. */
export function fromFieldValue(field: AuthField, value: AuthFieldValue): AuthFieldValue {
  return (field.type ?? "string") === "string" && typeof value === "string" ? value.trim() : value;
}
