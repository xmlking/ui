import { OrganizationInvitationEmail } from "@xmlking/ui/components/auth/emails/organization-invitation";
import { DeleteAccountEmail } from "@xmlking/ui/components/auth/emails/delete-account";
import { EmailChangeEmail } from "@xmlking/ui/components/auth/emails/email-change";
import { EmailChangedEmail } from "@xmlking/ui/components/auth/emails/email-changed";
import { EmailVerificationEmail } from "@xmlking/ui/components/auth/emails/email-verification";
import { MagicLinkEmail } from "@xmlking/ui/components/auth/emails/magic-link";
import { NewSignInEmail } from "@xmlking/ui/components/auth/emails/new-sign-in";
import { OtpEmail } from "@xmlking/ui/components/auth/emails/otp";
import { PasswordChangedEmail } from "@xmlking/ui/components/auth/emails/password-changed";
import { ResetPasswordEmail } from "@xmlking/ui/components/auth/emails/reset-password";
import { Button } from "@xmlking/ui/components/ui/button";
import * as React from "react";
import { render } from "react-email";

const request = {
  device: "Chrome on macOS",
  location: "London, UK",
  ip: "203.0.113.7",
  time: new Date("2026-12-06T10:42:00Z"),
};
const url = "https://example.com/api/auth/verify?token=3f9c1e7a";

const templates = {
  "Magic link": <MagicLinkEmail email="ada@example.com" request={request} url={url} />,
  "Sign-in code": <OtpEmail code="482916" email="ada@example.com" request={request} />,
  "Two-factor code": (
    <OtpEmail code="907314" email="ada@example.com" expiresInMinutes={3} purpose="two-factor" />
  ),
  "Verify email": <EmailVerificationEmail email="ada@example.com" name="Ada" url={url} />,
  "Reset password": <ResetPasswordEmail email="ada@example.com" request={request} url={url} />,
  "Email change": (
    <EmailChangeEmail
      currentEmail="ada@example.com"
      newEmail="ada@analytical.engine"
      request={request}
      url={url}
    />
  ),
  "Email changed": (
    <EmailChangedEmail
      newEmail="ada@analytical.engine"
      oldEmail="ada@example.com"
      request={request}
      secureUrl="https://example.com/auth/forgot-password"
    />
  ),
  "Organization invitation": (
    <OrganizationInvitationEmail
      email="grace@example.com"
      inviter="Ada Lovelace"
      organizationName="Analytical Engines"
      role="Admin"
      url={url}
    />
  ),
  "Delete account": <DeleteAccountEmail email="ada@example.com" request={request} url={url} />,
  "Password changed": (
    <PasswordChangedEmail
      email="ada@example.com"
      request={request}
      resetUrl="https://example.com/auth/forgot-password"
    />
  ),
  "New sign-in": (
    <NewSignInEmail
      devicesUrl="https://example.com/settings/security"
      email="ada@example.com"
      request={{ ...request, device: "Firefox on Linux", location: "Berlin, Germany" }}
    />
  ),
};
type Name = keyof typeof templates;

/** Every template, rendered with react-email's render(), as a mail app would show it. */
export default function EmailsDemo() {
  const [name, setName] = React.useState<Name>("Magic link");
  const [html, setHtml] = React.useState("");
  React.useEffect(() => {
    let current = true;
    void render(templates[name]).then((rendered) => {
      if (current) setHtml(rendered);
    });
    return () => {
      current = false;
    };
  }, [name]);

  return (
    <div className="flex w-full flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(templates) as Name[]).map((option) => (
          <Button
            aria-pressed={option === name}
            key={option}
            onClick={() => setName(option)}
            size="sm"
            variant={option === name ? "default" : "outline"}
          >
            {option}
          </Button>
        ))}
      </div>
      <iframe
        className="h-[760px] w-full rounded-lg border bg-[#f4f4f5]"
        sandbox=""
        srcDoc={html}
        title={`${name} email`}
      />
    </div>
  );
}
