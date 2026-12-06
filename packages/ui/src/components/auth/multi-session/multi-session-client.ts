import type {
  AuthCall,
  AuthClient,
  AuthResult,
  AuthSession,
} from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `multiSessionClient()` from better-auth/client/plugins. */
export type MultiSessionClient = AuthClient & {
  multiSession: {
    /** One session for each account signed in on this device. */
    listDeviceSessions(): Promise<AuthResult<AuthSession[]>>;
    setActive: AuthCall<{ sessionToken: string }>;
    revoke: AuthCall<{ sessionToken: string }>;
  };
};
