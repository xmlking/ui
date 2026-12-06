import type { AuthCall, AuthClient, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";

type Code = { code: string; trustDevice?: boolean };

/** A better-auth client with `twoFactorClient()` from better-auth/client/plugins. */
export type TwoFactorClient = AuthClient & {
  twoFactor: {
    /** `otp` when the server only sends codes by email; `totp` also needs an authenticator app. */
    enable: AuthCall<
      { password: string; issuer?: string },
      { method: "otp" } | { method: "totp"; totpURI: string; backupCodes: string[] }
    >;
    disable: AuthCall<{ password: string }>;
    verifyTotp: AuthCall<Code>;
    sendOtp(input?: { trustDevice?: boolean }): Promise<AuthResult<unknown>>;
    verifyOtp: AuthCall<Code>;
    verifyBackupCode: AuthCall<Code>;
    generateBackupCodes: AuthCall<{ password: string }, { backupCodes: string[] }>;
  };
};

/** What sign in answers instead of a session when the user has two-factor on. */
export type TwoFactorRedirect = { twoFactorRedirect: true; twoFactorMethods?: string[] };

export function isTwoFactorRedirect(data: unknown): data is TwoFactorRedirect {
  return (
    typeof data === "object" &&
    data !== null &&
    "twoFactorRedirect" in data &&
    data.twoFactorRedirect === true
  );
}
