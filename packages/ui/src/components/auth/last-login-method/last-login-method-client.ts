import type { AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `lastLoginMethodClient()` from better-auth/client/plugins. */
export type LastLoginMethodClient = AuthClient & {
  getLastUsedLoginMethod(): string | null;
};
