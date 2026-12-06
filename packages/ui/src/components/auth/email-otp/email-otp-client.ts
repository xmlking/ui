import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `emailOTPClient()` from better-auth/client/plugins. */
export type EmailOTPClient = AuthClient & {
  emailOtp: {
    sendVerificationOtp: AuthCall<{
      email: string;
      type: "sign-in" | "email-verification" | "forget-password";
    }>;
  };
  signIn: {
    emailOtp: AuthCall<{ email: string; otp: string }>;
  };
};
