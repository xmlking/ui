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

export const deleteAccountText = {
  subject: "Confirm deleting your {app} account",
  preview: "Open this link to delete the {app} account for {email}. It can't be undone.",
  label: "Delete account",
  title: "Delete your account?",
  intro:
    "Someone asked to delete the {app} account for {email}. Once you confirm, the account and everything in it are gone for good.",
  action: "Delete my account",
  fallback: "Button not working? Paste this link into your browser:",
  expiry: "Expires in {duration}",
  note: "Didn't ask for this? Ignore this email and your account stays. Consider changing your password.",
  footer: "You got this because someone asked to delete your {app} account.",
  ...requestLabels,
};

/** Confirms deleting an account, for better-auth's `user.deleteUser.sendDeleteAccountVerification`. */
export function DeleteAccountEmail({
  url,
  email,
  request,
  expiresInMinutes = 24 * 60,
  brand = defaultBrand,
  text: overrides,
}: {
  url: string;
  email: string;
  request?: EmailRequest;
  /** Match `deleteTokenExpiresIn`, in minutes: better-auth's default is a day. */
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof deleteAccountText>;
}) {
  const text = { ...deleteAccountText, ...overrides };
  const values = { app: brand.name, email, duration: duration(expiresInMinutes) };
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
      <EmailExpiry>{fill(text.expiry, values)}</EmailExpiry>
      <EmailAction brand={brand} fallback={text.fallback} href={url}>
        {text.action}
      </EmailAction>
      <EmailDetails
        brand={brand}
        labels={text}
        request={request}
        title={text.requestedFrom}
        tone="security"
      />
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

DeleteAccountEmail.PreviewProps = {
  url: "https://example.com/api/auth/delete-user/callback?token=7f3a9c",
  email: "ada@example.com",
  request: { device: "Firefox on Windows", time: new Date("2026-12-06T10:42:00Z") },
};

export default DeleteAccountEmail;
