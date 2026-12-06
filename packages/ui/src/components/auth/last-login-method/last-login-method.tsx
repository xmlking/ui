import type { LastLoginMethodClient } from "@/registry/ui-sdk/components/auth/last-login-method/last-login-method-client";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";

/**
 * A "Last used" badge on the sign-in method this device used last: the email form, a social
 * provider, a passkey, a magic link or a code. better-auth's `lastLoginMethod()` plugin keeps it
 * in a cookie; pass the client created with `lastLoginMethodClient()`.
 */
export function lastLoginMethodPlugin(client: LastLoginMethodClient) {
  return defineAuthPlugin({
    id: "last-login-method",
    lastUsedMethod: () => client.getLastUsedLoginMethod(),
  });
}
