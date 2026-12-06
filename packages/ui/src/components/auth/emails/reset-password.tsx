import {
  defaultBrand,
  duration,
  EmailAction,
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

export const resetPasswordText = {
  subject: "Reset your {app} password",
  preview: "Choose a new password for {email}. The link works once.",
  label: "Password reset",
  title: "Reset your password",
  intro:
    "Someone asked to reset the password of the {app} account for {email}. If it was you, choose a new one.",
  action: "Choose a new password",
  fallback: "Button not working? Paste this link into your browser:",
  expiry: "Works once, for {duration}",
  note: "Didn't ask for this? Your password hasn't changed, and won't unless someone opens this link. You can ignore this email.",
  footer: "You got this because a password reset was requested for this address on {app}.",
  ...requestLabels,
};

export function ResetPasswordEmail({
  url,
  email,
  request,
  expiresInMinutes = 60,
  brand = defaultBrand,
  text: overrides,
}: {
  url: string;
  email: string;
  request?: EmailRequest;
  /** better-auth's reset link lasts an hour unless you set `resetPasswordTokenExpiresIn`. */
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof resetPasswordText>;
}) {
  const text = { ...resetPasswordText, ...overrides };
  const values = { app: brand.name, email, duration: duration(expiresInMinutes) };
  return (
    <EmailLayout
      brand={brand}
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={text.title}
    >
      <EmailText>{fill(text.intro, values)}</EmailText>
      <EmailExpiry>{fill(text.expiry, values)}</EmailExpiry>
      <EmailAction brand={brand} fallback={text.fallback} href={url}>
        {text.action}
      </EmailAction>
      <EmailDetails brand={brand} labels={text} request={request} title={text.requestedFrom} />
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

ResetPasswordEmail.PreviewProps = {
  url: "https://example.com/auth/reset-password?token=5e7a9c1b",
  email: "ada@example.com",
  request: {
    device: "Firefox on Windows",
    ip: "203.0.113.7",
    time: new Date("2026-12-06T10:42:00Z"),
  },
};

export default ResetPasswordEmail;
