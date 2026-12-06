import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `usernameClient()` from better-auth/client/plugins. */
export type UsernameClient = AuthClient & {
  signIn: {
    username: AuthCall<{ username: string; password: string; rememberMe?: boolean }>;
  };
  signUp: {
    email: AuthCall<{
      name: string;
      email: string;
      password: string;
      username?: string;
      callbackURL?: string;
    }>;
  };
  isUsernameAvailable: AuthCall<{ username: string }, { available: boolean }>;
};
