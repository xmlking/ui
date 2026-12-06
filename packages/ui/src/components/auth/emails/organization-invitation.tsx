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

export const organizationInvitationText = {
  subject: "{inviter} invited you to {organization} on {app}",
  preview: "Join {organization} on {app} as {role}.",
  label: "Invitation",
  title: "Join {organization}",
  intro: "{inviter} invited you to join {organization} on {app} as {role}.",
  action: "Accept the invitation",
  fallback: "Button not working? Paste this link into your browser:",
  expiry: "Expires in {duration}",
  note: "Not expecting this? You can ignore it: nothing happens unless you accept.",
  footer: "You got this because {inviter} invited {email} to {organization} on {app}.",
};

/** Invites someone to an organization, for the organization plugin's `sendInvitationEmail`. */
export function OrganizationInvitationEmail({
  url,
  email,
  organizationName,
  inviter,
  role,
  expiresInMinutes = 48 * 60,
  brand = defaultBrand,
  text: overrides,
}: {
  /** Your accept-invitation view, like `/auth/accept-invitation?id=…`. */
  url: string;
  email: string;
  organizationName: string;
  /** Who invited them, like their name or email. */
  inviter: string;
  /** The role they'll have, as a person would read it, like "Admin". */
  role: string;
  /** Match `invitationExpiresIn`, in minutes: better-auth's default is 48 hours. */
  expiresInMinutes?: number;
  brand?: EmailBrand;
  text?: Partial<typeof organizationInvitationText>;
}) {
  const text = { ...organizationInvitationText, ...overrides };
  const values = {
    app: brand.name,
    email,
    organization: organizationName,
    inviter,
    role,
    duration: duration(expiresInMinutes),
  };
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
        {text.action}
      </EmailAction>
      <EmailNote>{text.note}</EmailNote>
    </EmailLayout>
  );
}

OrganizationInvitationEmail.PreviewProps = {
  url: "https://example.com/auth/accept-invitation?id=8d2f",
  email: "grace@example.com",
  organizationName: "Analytical Engines",
  inviter: "Ada Lovelace",
  role: "Admin",
};

export default OrganizationInvitationEmail;
