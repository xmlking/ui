import {
  defaultBrand,
  duration,
  EmailCode,
  EmailDetails,
  type EmailBrand,
  EmailExpiry,
  EmailLayout,
  EmailNote,
  type EmailRequest,
  EmailText,
  fill,
  requestLabels,
} from "@/registry/ui-sdk/components/auth/emails/email-layout";

export type OtpPurpose =
  | "sign-in"
  | "two-factor"
  | "email-verification"
  | "change-email"
  | "forget-password";

export const otpText = {
  subject: "{code} is your {app} code",
  preview: "Your code is {code}. It expires in {duration}.",
  label: "One-time code",
  codeLabel: "Your code",
  expiry: "Expires in {duration}",
  "sign-in.title": "Your sign-in code",
  "sign-in.intro": "Enter this code to sign in to {app} as {email}.",
  "two-factor.title": "Your two-factor code",
  "two-factor.intro":
    "Enter this code to finish signing in to {app}. Your password was correct; this is the second step.",
  "email-verification.title": "Confirm your email",
  "email-verification.intro": "Enter this code to confirm that {email} is yours.",
  "change-email.title": "Confirm your new email",
  "change-email.intro": "Enter this code to make {email} the email of your {app} account.",
  "forget-password.title": "Reset your password",
  "forget-password.intro": "Enter this code to choose a new password for {email}.",
  note: "Didn't ask for a code? You can ignore this email. Never share this code: {app} will never ask you for it.",
  footer: "You got this because a code was requested for this address on {app}.",
  ...requestLabels,
};

/**
 * A one-time code, for better-auth's email OTP (`type` is its purpose) and two-factor
 * (`purpose: "two-factor"`) plugins.
 */
export function OtpEmail({
  code,
  email,
  purpose = "sign-in",
  request,
  expiresInMinutes = 5,
  brand = defaultBrand,
  text: overrides,
}: {
  code: string;
  email: string;
  purpose?: OtpPurpose;
  request?: EmailRequest;
  /** better-auth's email OTP lasts 5 minutes, two-factor's 3, unless you set `expiresIn` or `period`. */
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof otpText>;
}) {
  const text = { ...otpText, ...overrides };
  const values = { app: brand.name, email, code, duration: duration(expiresInMinutes) };
  return (
    <EmailLayout
      brand={brand}
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={text[`${purpose}.title`]}
    >
      <EmailText>{fill(text[`${purpose}.intro`], values)}</EmailText>
      <EmailCode code={code} label={text.codeLabel} />
      <EmailExpiry>{fill(text.expiry, values)}</EmailExpiry>
      <EmailDetails brand={brand} labels={text} request={request} title={text.requestedFrom} />
      <EmailNote>{fill(text.note, values)}</EmailNote>
    </EmailLayout>
  );
}

OtpEmail.PreviewProps = {
  code: "482916",
  email: "ada@example.com",
  purpose: "sign-in" as const,
  request: {
    device: "Safari on iOS",
    location: "Paris, France",
    time: new Date("2026-12-06T10:42:00Z"),
  },
};

export default OtpEmail;
