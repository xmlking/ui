import {
  defaultBrand,
  duration,
  EmailAction,
  type EmailBrand,
  EmailExpiry,
  EmailLayout,
  EmailNote,
  EmailText,
  fill,
} from "@/registry/ui-sdk/components/auth/emails/email-layout";

export const emailVerificationText = {
  subject: "Confirm your email for {app}",
  preview: "One click to confirm {email} and finish setting up your account.",
  label: "Verify email",
  title: "Confirm your email",
  greeting: "Hi {name},",
  intro: "Confirm that {email} is yours to finish setting up your {app} account.",
  action: "Confirm my email",
  fallback: "Button not working? Paste this link into your browser:",
  expiry: "Expires in {duration}",
  note: "Didn't create an account? Someone may have typed your address by mistake. You can ignore this email.",
  footer: "You got this because this address was used to sign up for {app}.",
};

export function EmailVerificationEmail({
  url,
  email,
  name,
  expiresInMinutes = 60,
  brand = defaultBrand,
  text: overrides,
}: {
  url: string;
  email: string;
  name?: string;
  /** better-auth's verification link lasts an hour unless you set `expiresIn`. */
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof emailVerificationText>;
}) {
  const text = { ...emailVerificationText, ...overrides };
  const values = { app: brand.name, email, name, duration: duration(expiresInMinutes) };
  return (
    <EmailLayout
      brand={brand}
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={text.title}
    >
      {name && <EmailText>{fill(text.greeting, values)}</EmailText>}
      <EmailText>{fill(text.intro, values)}</EmailText>
      <EmailExpiry>{fill(text.expiry, values)}</EmailExpiry>
      <EmailAction brand={brand} fallback={text.fallback} href={url}>
        {text.action}
      </EmailAction>
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

EmailVerificationEmail.PreviewProps = {
  url: "https://example.com/api/auth/verify-email?token=8b2d4f6a",
  email: "ada@example.com",
  name: "Ada",
};

export default EmailVerificationEmail;
