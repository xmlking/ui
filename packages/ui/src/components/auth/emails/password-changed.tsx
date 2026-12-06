import {
  defaultBrand,
  EmailAction,
  EmailDetails,
  type EmailBrand,
  EmailLayout,
  EmailNote,
  type EmailRequest,
  EmailText,
  fill,
  requestLabels,
} from "@/registry/ui-sdk/components/auth/emails/email-layout";

export const passwordChangedText = {
  subject: "Your {app} password was changed",
  preview: "The password for {email} just changed. If that was you, there's nothing to do.",
  label: "Security",
  title: "Your password was changed",
  intro:
    "The password of the {app} account for {email} was just changed. If that was you, there's nothing else to do.",
  requestedFrom: "Changed from",
  notYou: "Wasn't you? Reset your password now to lock them out:",
  action: "Reset my password",
  fallback: "Button not working? Paste this link into your browser:",
  note: "We send this after every password change, so you always know.",
  footer: "You got this because the password of your {app} account changed.",
  device: requestLabels.device,
  location: requestLabels.location,
  ip: requestLabels.ip,
  time: requestLabels.time,
};

/** Tells the user their password changed, for better-auth's `onPasswordReset` or your own hook. */
export function PasswordChangedEmail({
  email,
  resetUrl,
  request,
  brand = defaultBrand,
  text: overrides,
}: {
  email: string;
  /** Where to start a reset if it wasn't them, like your forgot-password page. */
  resetUrl: string;
  request?: EmailRequest;
  brand?: EmailBrand;
  text?: Partial<typeof passwordChangedText>;
}) {
  const text = { ...passwordChangedText, ...overrides };
  const values = { app: brand.name, email };
  return (
    <EmailLayout
      brand={brand}
      tone="security"
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={text.title}
    >
      <EmailText>{fill(text.intro, values)}</EmailText>
      <EmailDetails
        brand={brand}
        labels={text}
        request={request}
        title={text.requestedFrom}
        tone="security"
      />
      <EmailText>{text.notYou}</EmailText>
      <EmailAction brand={brand} fallback={text.fallback} href={resetUrl}>
        {text.action}
      </EmailAction>
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

PasswordChangedEmail.PreviewProps = {
  email: "ada@example.com",
  resetUrl: "https://example.com/auth/forgot-password",
  request: {
    device: "Chrome on macOS",
    location: "London, UK",
    time: new Date("2026-12-06T10:42:00Z"),
  },
};

export default PasswordChangedEmail;
