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

export const newSignInText = {
  subject: "New sign-in to your {app} account",
  preview: "{device} just signed in to {email}. Was it you?",
  label: "Security",
  title: "New sign-in to your account",
  intro: "Your {app} account, {email}, was just signed in to from a device we haven't seen before.",
  requestedFrom: "Signed in from",
  notYou: "Wasn't you? Sign that device out and change your password:",
  action: "Review my devices",
  fallback: "Button not working? Paste this link into your browser:",
  note: "If it was you, there's nothing to do. We tell you about every new device, so nobody signs in unnoticed.",
  footer: "You got this because your {app} account was signed in to from a new device.",
  device: requestLabels.device,
  location: requestLabels.location,
  ip: requestLabels.ip,
  time: requestLabels.time,
};

/** A new-device alert: send it from better-auth's `databaseHooks.session.create.after`. */
export function NewSignInEmail({
  email,
  devicesUrl,
  request,
  brand = defaultBrand,
  text: overrides,
}: {
  email: string;
  /** The security settings, where the user can sign devices out. */
  devicesUrl: string;
  request?: EmailRequest;
  brand?: EmailBrand;
  text?: Partial<typeof newSignInText>;
}) {
  const text = { ...newSignInText, ...overrides };
  const values = { app: brand.name, email, device: request?.device ?? "A new device" };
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
      <EmailAction brand={brand} fallback={text.fallback} href={devicesUrl}>
        {text.action}
      </EmailAction>
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

NewSignInEmail.PreviewProps = {
  email: "ada@example.com",
  devicesUrl: "https://example.com/settings/security",
  request: {
    device: "Firefox on Linux",
    location: "Berlin, Germany",
    ip: "198.51.100.24",
    time: new Date("2026-12-06T10:42:00Z"),
  },
};

export default NewSignInEmail;
