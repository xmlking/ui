import { createFormHook } from "@tanstack/react-form";

import { FormError, PasswordStrength } from "@/registry/ui-sdk/components/auth/auth-form";
import { fieldContext, formContext } from "@/registry/ui-sdk/components/form/context";
import { FormWrapper } from "@/registry/ui-sdk/components/form/form-wrapper";
import { OTPField } from "@/registry/ui-sdk/components/form/otp-field";
import { PasswordField } from "@/registry/ui-sdk/components/form/password-field";
import { SubmitButton } from "@/registry/ui-sdk/components/form/submit-button";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";

export const CODE_LENGTH = 6;
export const RESEND_SECONDS = 60;

export const emailOtpText = {
  button: "Email me a code",
  title: "Sign in with a code",
  description: "We'll email you a one-time code. No password needed.",
  submit: "Send code",
  codeTitle: "Enter your code",
  codeSent: "We sent a {length}-digit code to {email}.",
  code: "Code",
  codeRequired: "Enter the {length}-digit code.",
  verify: "Sign in",
  resend: "Send a new code",
  resendIn: "Send a new code in {seconds}s",
  otherEmail: "Use another email",
  usePassword: "Sign in with a password",
  verifyTitle: "Verify your email",
  verifyDescription: "Enter your email and we'll send you a code to verify it.",
  verifySubmit: "Verify email",
  verified: "Email verified.",
  verifiedSignIn: "Email verified. Sign in to continue.",
  resetTitle: "Reset your password",
  resetDescription: "Enter your email and we'll send you a code to reset your password.",
  resetCodeSent: "Enter the {length}-digit code we sent to {email} and choose a new password.",
  newPassword: "New password",
  resetSubmit: "Reset password",
  reset: "Your password is reset. Sign in with your new password.",
  changeTitle: "Email",
  changeDescription: "The address you sign in with.",
  newEmail: "New email",
  changeSubmit: "Send code",
  changeCodeSent: "Enter the {length}-digit code we sent to {email}.",
  changeVerify: "Change email",
  changed: "Email changed.",
};

/** The fields the code forms use, so they work whatever the app's use-app-form.tsx has. */
export const { useAppForm: useOtpForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { OTPField, PasswordField, TextField },
  formComponents: { FormError, FormWrapper, PasswordStrength, SubmitButton },
});

/** The code errors better-auth answers, on the `otp` field. */
export const OTP_ERRORS = { INVALID_OTP: "otp", OTP_EXPIRED: "otp", TOO_MANY_ATTEMPTS: "otp" };

export function useCodeCheck() {
  const text = useLocalization("emailOtp", emailOtpText);
  return (otp: string) =>
    otp.length === CODE_LENGTH ? undefined : format(text.codeRequired, { length: CODE_LENGTH });
}

/** Submits once the whole code is in, for `<form.AppField name="otp" listeners>`. */
export const submitWhenComplete = (submit: () => void) => ({
  onChange: ({ value }: { value: string }) => {
    if (value.length === CODE_LENGTH) submit();
  },
});

/** The code boxes, inside `<form.AppField name="otp">`. */
export function CodeInput() {
  const text = useLocalization("emailOtp", emailOtpText);
  return (
    <OTPField
      autoComplete="one-time-code"
      classNames={{ label: "sr-only" }}
      label={text.code}
      maxLength={CODE_LENGTH}
    />
  );
}
