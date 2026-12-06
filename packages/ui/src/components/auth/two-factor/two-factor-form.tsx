import { createFormHook } from "@tanstack/react-form";

import { FormError } from "@/registry/ui-sdk/components/auth/auth-form";
import { CheckboxField } from "@/registry/ui-sdk/components/form/checkbox-field";
import { fieldContext, formContext } from "@/registry/ui-sdk/components/form/context";
import { FormWrapper } from "@/registry/ui-sdk/components/form/form-wrapper";
import { OTPField } from "@/registry/ui-sdk/components/form/otp-field";
import { PasswordField } from "@/registry/ui-sdk/components/form/password-field";
import { SubmitButton } from "@/registry/ui-sdk/components/form/submit-button";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";

export const twoFactorText = {
  title: "Two-factor authentication",
  totpDescription: "Enter the code from your authenticator app.",
  otpDescription: "Enter the code we emailed you.",
  backupDescription: "Enter one of your backup codes. Each works once.",
  code: "Code",
  backupCode: "Backup code",
  codeRequired: "Enter the 6-digit code.",
  backupCodeRequired: "Enter a backup code.",
  trustDevice: "Trust this device for 30 days",
  verify: "Verify",
  useTotp: "Use your authenticator app",
  useOtp: "Email me a code instead",
  useBackup: "Use a backup code",
  otpSent: "We emailed you a code.",
  backToSignIn: "Back to sign in",
  // Settings
  cardDescription: "Ask for a code from your phone, as well as your password, when you sign in.",
  on: "On",
  off: "Off",
  enable: "Turn on",
  disable: "Turn off",
  enabled: "Two-factor authentication is on.",
  disabled: "Two-factor authentication is off.",
  newCodes: "New backup codes",
  password: "Password",
  passwordDescription: "Confirm it's you with your password.",
  continue: "Continue",
  cancel: "Cancel",
  scan: "Scan this QR code with your authenticator app, then enter the code it shows.",
  qrLabel: "QR code for your authenticator app",
  secret: "Or enter this key: {secret}",
  backupCodesTitle: "Save your backup codes",
  backupCodesDescription:
    "Use one to sign in if you lose your phone. Each works once, and you won't see them again.",
  copy: "Copy codes",
  copied: "Backup codes copied.",
  done: "Done",
};

export const { useAppForm: useTwoFactorForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { CheckboxField, OTPField, PasswordField, TextField },
  formComponents: { FormError, FormWrapper, SubmitButton },
});
