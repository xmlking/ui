import {
  defaultBrand,
  EmailAction,
  EmailDetails,
  type EmailBrand,
  EmailFromTo,
  EmailLayout,
  EmailNote,
  type EmailRequest,
  EmailText,
  fill,
  requestLabels,
} from "@/registry/ui-sdk/components/auth/emails/email-layout";

export const emailChangedText = {
  subject: "The email of your {app} account was changed",
  preview:
    "Your {app} account now signs in with {newEmail}. If that was you, there's nothing to do.",
  label: "Security",
  title: "Your email was changed",
  intro:
    "Your {app} account now signs in with a new email address. We're writing to the old one so you know.",
  from: "From",
  to: "To",
  requestedFrom: "Changed from",
  notYou: "Wasn't you? Someone may have your account. Reset your password and contact us:",
  action: "Secure my account",
  fallback: "Button not working? Paste this link into your browser:",
  note: "We send this to your old address after every email change, so you always know.",
  footer: "You got this because the email of your {app} account changed from this address.",
  device: requestLabels.device,
  location: requestLabels.location,
  ip: requestLabels.ip,
  time: requestLabels.time,
};

/**
 * Tells the old address that the account's email changed, for a server hook that runs after
 * the change, like better-auth's `databaseHooks.user.update.after`.
 */
export function EmailChangedEmail({
  oldEmail,
  newEmail,
  secureUrl,
  request,
  brand = defaultBrand,
  text: overrides,
}: {
  oldEmail: string;
  newEmail: string;
  /** Where to go if it wasn't them, like your forgot-password or support page. */
  secureUrl: string;
  request?: EmailRequest;
  brand?: EmailBrand;
  text?: Partial<typeof emailChangedText>;
}) {
  const text = { ...emailChangedText, ...overrides };
  const values = { app: brand.name, oldEmail, newEmail };
  return (
    <EmailLayout
      brand={brand}
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={text.title}
      tone="security"
    >
      <EmailText>{fill(text.intro, values)}</EmailText>
      <EmailFromTo from={oldEmail} labels={text} to={newEmail} />
      <EmailDetails
        brand={brand}
        labels={text}
        request={request}
        title={text.requestedFrom}
        tone="security"
      />
      <EmailText>{text.notYou}</EmailText>
      <EmailAction brand={brand} fallback={text.fallback} href={secureUrl}>
        {text.action}
      </EmailAction>
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

EmailChangedEmail.PreviewProps = {
  oldEmail: "ada@example.com",
  newEmail: "ada@analytical.engine",
  secureUrl: "https://example.com/auth/forgot-password",
  request: { device: "Chrome on macOS", time: new Date("2026-12-06T10:42:00Z") },
};

export default EmailChangedEmail;
