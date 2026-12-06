import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A better-auth client with `emailOTPClient()` from better-auth/client/plugins. */
export type EmailOTPClient = AuthClient & {
  emailOtp: {
    sendVerificationOtp: AuthCall<{
      email: string;
      type: "sign-in" | "email-verification" | "forget-password" | "change-email";
    }>;
    verifyEmail: AuthCall<{ email: string; otp: string }>;
    requestPasswordReset: AuthCall<{ email: string }>;
    resetPassword: AuthCall<{ email: string; otp: string; password: string }>;
    requestEmailChange: AuthCall<{ newEmail: string; otp?: string }>;
    changeEmail: AuthCall<{ newEmail: string; otp: string }>;
  };
  signIn: {
    emailOtp: AuthCall<{ email: string; otp: string }>;
  };
};
