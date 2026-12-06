import type { AuthErrorShape, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import type { AuthLocalization } from "@/registry/ui-sdk/lib/auth/localization";

/** A failed better-auth call, thrown so TanStack Query and Form see it as an error. */
export class AuthClientError extends Error {
  readonly code: string | undefined;
  readonly status: number;

  constructor({ code, message, status, statusText }: AuthErrorShape) {
    super(message || statusText || code || "Auth request failed");
    this.name = "AuthClientError";
    this.code = code;
    this.status = status;
  }
}

/** Resolves a better-auth call to its data, or throws its error as an AuthClientError. */
export async function unwrap<T>(call: Promise<AuthResult<T>>): Promise<T> {
  const result = await call;
  if (result.error) throw new AuthClientError(result.error);
  return result.data;
}

export function isAuthError(error: unknown, code?: string): error is AuthClientError {
  return error instanceof AuthClientError && (code === undefined || error.code === code);
}

/** The text to show for an error: its code's message, else what the server said. */
export function errorMessage(error: unknown, localization: AuthLocalization): string {
  const { errors } = localization;
  if (error instanceof AuthClientError) {
    if (error.code && errors[error.code]) return errors[error.code]!;
    if (error.status === 429) return errors.tooManyRequests;
    return error.message || errors.generic;
  }
  return errors.generic;
}
