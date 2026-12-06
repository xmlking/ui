import {
  defaultBrand,
  duration,
  EmailAction,
  EmailDetails,
  type EmailBrand,
  EmailExpiry,
  EmailFromTo,
  EmailLayout,
  EmailNote,
  type EmailRequest,
  EmailText,
  fill,
  requestLabels,
} from "@/registry/ui-sdk/components/auth/emails/email-layout";

export const emailChangeText = {
  subject: "Confirm your new email for {app}",
  preview: "Confirm moving your account from {currentEmail} to {newEmail}.",
  label: "Email change",
  title: "Change your email?",
  intro:
    "Someone asked to change the email of your {app} account. Once you confirm, you'll sign in with the new one.",
  from: "From",
  to: "To",
  action: "Confirm the change",
  fallback: "Button not working? Paste this link into your browser:",
  expiry: "Expires in {duration}",
  note: "Didn't ask for this? Don't confirm it: your email stays as it is. Consider changing your password.",
  footer: "You got this because an email change was requested for your {app} account.",
  ...requestLabels,
};

/**
 * Confirms a change of email, for better-auth's `sendChangeEmailConfirmation`, which mails the
 * current address.
 */
export function EmailChangeEmail({
  url,
  currentEmail,
  newEmail,
  request,
  expiresInMinutes = 60,
  brand = defaultBrand,
  text: overrides,
}: {
  url: string;
  currentEmail: string;
  newEmail: string;
  request?: EmailRequest;
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof emailChangeText>;
}) {
  const text = { ...emailChangeText, ...overrides };
  const values = { app: brand.name, currentEmail, newEmail, duration: duration(expiresInMinutes) };
  return (
    <EmailLayout
      brand={brand}
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={text.title}
    >
      <EmailText>{fill(text.intro, values)}</EmailText>
      <EmailFromTo from={currentEmail} labels={text} to={newEmail} />
      <EmailExpiry>{fill(text.expiry, values)}</EmailExpiry>
      <EmailAction brand={brand} fallback={text.fallback} href={url}>
        {text.action}
      </EmailAction>
      <EmailDetails brand={brand} labels={text} request={request} title={text.requestedFrom} />
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

EmailChangeEmail.PreviewProps = {
  url: "https://example.com/api/auth/verify-email?token=2c4e6a8b",
  currentEmail: "ada@example.com",
  newEmail: "ada@analytical.engine",
  request: { device: "Chrome on macOS", time: new Date("2026-12-06T10:42:00Z") },
};

export default EmailChangeEmail;
