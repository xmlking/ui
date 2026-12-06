import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `magicLinkClient()` from better-auth/client/plugins. */
export type MagicLinkClient = AuthClient & {
  signIn: {
    magicLink: AuthCall<{
      email: string;
      name?: string;
      callbackURL?: string;
      newUserCallbackURL?: string;
      errorCallbackURL?: string;
    }>;
  };
};
