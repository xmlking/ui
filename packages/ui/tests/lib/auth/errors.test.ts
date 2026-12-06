import { describe, expect, it } from "vite-plus/test";

import {
  AuthClientError,
  errorMessage,
  isAuthError,
  unwrap,
} from "@/registry/ui-sdk/lib/auth/errors";
import { defaultLocalization, mergeLocalization } from "@/registry/ui-sdk/lib/auth/localization";

const failure = (status: number, code?: string, message?: string) =>
  Promise.resolve({ data: null, error: { status, statusText: "Error", code, message } });

describe("unwrap", () => {
  it("resolves a call's data", async () => {
    await expect(unwrap(Promise.resolve({ data: { id: 1 }, error: null }))).resolves.toEqual({
      id: 1,
    });
  });

  it("throws the call's error with its code and status", async () => {
    const error = await unwrap(failure(401, "INVALID_EMAIL_OR_PASSWORD", "Invalid")).catch(
      (thrown: unknown) => thrown,
    );
    expect(error).toBeInstanceOf(AuthClientError);
    expect(isAuthError(error, "INVALID_EMAIL_OR_PASSWORD")).toBe(true);
    expect(isAuthError(error, "USER_NOT_FOUND")).toBe(false);
    expect(error).toMatchObject({ status: 401, message: "Invalid" });
  });
});

describe("errorMessage", () => {
  const text = mergeLocalization();
  const message = async (status: number, code?: string, server?: string) =>
    errorMessage(await unwrap(failure(status, code, server)).catch((e: unknown) => e), text);

  it("uses the code's text", async () => {
    expect(await message(401, "INVALID_EMAIL_OR_PASSWORD")).toBe(
      defaultLocalization.errors.INVALID_EMAIL_OR_PASSWORD,
    );
  });

  it("falls back to the server's message for a code it doesn't know", async () => {
    expect(await message(400, "SOME_PLUGIN_ERROR", "Plugin says no")).toBe("Plugin says no");
  });

  it("explains rate limiting", async () => {
    expect(await message(429)).toBe(text.errors.tooManyRequests);
  });

  it("never shows a non-auth error's internals", () => {
    expect(errorMessage(new Error("undefined is not a function"), text)).toBe(text.errors.generic);
  });

  it("uses overridden text", async () => {
    const custom = mergeLocalization({ errors: { INVALID_TOKEN: "Link expired" } });
    const error = await unwrap(failure(400, "INVALID_TOKEN")).catch((e: unknown) => e);
    expect(errorMessage(error, custom)).toBe("Link expired");
    expect(custom.errors.generic).toBe(text.errors.generic);
  });
});
