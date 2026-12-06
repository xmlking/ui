import type { AuthClient, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `anonymousClient()` from better-auth/client/plugins. */
export type AnonymousClient = AuthClient & {
  signIn: {
    anonymous(): Promise<AuthResult<unknown>>;
  };
};
