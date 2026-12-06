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

export const magicLinkText = {
  subject: "Your sign-in link for {app}",
  preview: "Sign in to {app} with one click. The link works once.",
  label: "Sign-in link",
  title: "Sign in to {app}",
  intro: "Use the button below to sign in as {email}. No password needed.",
  action: "Sign in to {app}",
  fallback: "Button not working? Paste this link into your browser:",
  expiry: "Works once, for {duration}",
  note: "Didn't try to sign in? You can ignore this email: nobody gets in without this link.",
  footer: "You got this because someone asked to sign in to {app} with this address.",
  ...requestLabels,
};

export function MagicLinkEmail({
  url,
  email,
  request,
  expiresInMinutes = 5,
  brand = defaultBrand,
  text: overrides,
}: {
  url: string;
  email: string;
  request?: EmailRequest;
  /** better-auth's magic link lasts 5 minutes unless you set `expiresIn`. */
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof magicLinkText>;
}) {
  const text = { ...magicLinkText, ...overrides };
  const values = { app: brand.name, email, duration: duration(expiresInMinutes) };
  return (
    <EmailLayout
      brand={brand}
      footer={fill(text.footer, values)}
      label={text.label}
      preview={fill(text.preview, values)}
      title={fill(text.title, values)}
    >
      <EmailText>{fill(text.intro, values)}</EmailText>
      <EmailExpiry>{fill(text.expiry, values)}</EmailExpiry>
      <EmailAction brand={brand} fallback={text.fallback} href={url}>
        {fill(text.action, values)}
      </EmailAction>
      <EmailDetails brand={brand} labels={text} request={request} title={text.requestedFrom} />
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

MagicLinkEmail.PreviewProps = {
  url: "https://example.com/api/auth/magic-link/verify?token=3f9c1e7a",
  email: "ada@example.com",
  request: {
    device: "Chrome on macOS",
    location: "London, UK",
    time: new Date("2026-12-06T10:42:00Z"),
  },
};

export default MagicLinkEmail;
