import type {
  AuthCall,
  AuthClient,
  AuthFetchOptions,
} from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `usernameClient()` from better-auth/client/plugins. */
export type UsernameClient = AuthClient & {
  signIn: {
    username: AuthCall<{
      username: string;
      password: string;
      rememberMe?: boolean;
      fetchOptions?: AuthFetchOptions;
    }>;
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
  /** better-auth's `updateUser`, which takes `username` with the username plugin. */
  updateUser: AuthCall<{
    name?: string;
    image?: string | null;
    username?: string;
    displayUsername?: string;
  }>;
  isUsernameAvailable: AuthCall<{ username: string }, { available: boolean }>;
};
