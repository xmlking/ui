import type { AuthCall, AuthClient, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";

export type Passkey = {
  id: string;
  name?: string | null;
  deviceType: string;
  backedUp: boolean;
  createdAt: Date;
};

/** A better-auth client with `passkeyClient()` from @better-auth/passkey/client. */
export type PasskeyClient = AuthClient & {
  signIn: {
    passkey(input?: { autoFill?: boolean }): Promise<AuthResult<unknown>>;
  };
  passkey: {
    addPasskey(input?: { name?: string }): Promise<AuthResult<unknown>>;
    listUserPasskeys(): Promise<AuthResult<Passkey[]>>;
    deletePasskey: AuthCall<{ id: string }>;
    updatePasskey: AuthCall<{ id: string; name: string }>;
  };
};
