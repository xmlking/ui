import { type EmailRequest, fill } from "@xmlking/ui/components/auth/emails/email-layout";
import {
  DeleteAccountEmail,
  deleteAccountText,
} from "@xmlking/ui/components/auth/emails/delete-account";
import { emailChangeText, EmailChangeEmail } from "@xmlking/ui/components/auth/emails/email-change";
import {
  EmailChangedEmail,
  emailChangedText,
} from "@xmlking/ui/components/auth/emails/email-changed";
import {
  emailVerificationText,
  EmailVerificationEmail,
} from "@xmlking/ui/components/auth/emails/email-verification";
import {
  OrganizationInvitationEmail,
  organizationInvitationText,
} from "@xmlking/ui/components/auth/emails/organization-invitation";
import { MagicLinkEmail, magicLinkText } from "@xmlking/ui/components/auth/emails/magic-link";
import { NewSignInEmail, newSignInText } from "@xmlking/ui/components/auth/emails/new-sign-in";
import { OtpEmail, type OtpPurpose, otpText } from "@xmlking/ui/components/auth/emails/otp";
import {
  PasswordChangedEmail,
  passwordChangedText,
} from "@xmlking/ui/components/auth/emails/password-changed";
import {
  ResetPasswordEmail,
  resetPasswordText,
} from "@xmlking/ui/components/auth/emails/reset-password";
import { describeDevice } from "@xmlking/ui/components/auth/settings/sessions-card";
import { render } from "react-email";
import type * as React from "react";

import { sendEmail } from "./mailbox.server";

const brand = {
  name: "xmlking/ui",
  url: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  accent: "#7c3aed",
};

const subject = (template: string, values: Record<string, string> = {}) =>
  fill(template, { app: brand.name, ...values });

/** Where a request came from, for the "Requested from" panel. */
export function requestDetails(
  request: Request | undefined | null,
  userAgent?: string | null,
): EmailRequest {
  const agent = userAgent ?? request?.headers.get("user-agent");
  const device = describeDevice(agent);
  return {
    device: device ? `${device.browser} on ${device.os}` : undefined,
    ip: request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || undefined,
    time: new Date(),
  };
}

async function send(
  to: string,
  subject: string,
  email: React.ReactElement,
  extra: { url?: string; code?: string },
) {
  // A plain-text part too, for mail apps that don't show HTML.
  const [html, text] = await Promise.all([render(email), render(email, { plainText: true })]);
  await sendEmail({ to, subject, html, text, ...extra });
}

export const emails = {
  verifyEmail: ({ email, name, url }: { email: string; name: string; url: string }) =>
    send(
      email,
      subject(emailVerificationText.subject),
      <EmailVerificationEmail brand={brand} email={email} name={name} url={url} />,
      { url },
    ),

  resetPassword: ({ email, url }: { email: string; url: string }, request?: Request) =>
    send(
      email,
      subject(resetPasswordText.subject),
      <ResetPasswordEmail
        brand={brand}
        email={email}
        request={requestDetails(request)}
        url={url}
      />,
      { url },
    ),

  magicLink: ({ email, url }: { email: string; url: string }, request?: Request) =>
    send(
      email,
      subject(magicLinkText.subject),
      <MagicLinkEmail brand={brand} email={email} request={requestDetails(request)} url={url} />,
      { url },
    ),

  otp: (
    {
      email,
      code,
      purpose,
      minutes,
    }: { email: string; code: string; purpose: OtpPurpose; minutes: number },
    request?: Request,
  ) =>
    send(
      email,
      subject(otpText.subject, { code }),
      <OtpEmail
        brand={brand}
        code={code}
        email={email}
        expiresInMinutes={minutes}
        purpose={purpose}
        request={requestDetails(request)}
      />,
      { code },
    ),

  emailChange: (
    { currentEmail, newEmail, url }: { currentEmail: string; newEmail: string; url: string },
    request?: Request,
  ) =>
    send(
      currentEmail,
      subject(emailChangeText.subject),
      <EmailChangeEmail
        brand={brand}
        currentEmail={currentEmail}
        newEmail={newEmail}
        request={requestDetails(request)}
        url={url}
      />,
      { url },
    ),

  emailChanged: (
    { oldEmail, newEmail }: { oldEmail: string; newEmail: string },
    request?: Request,
  ) =>
    send(
      oldEmail,
      subject(emailChangedText.subject),
      <EmailChangedEmail
        brand={brand}
        newEmail={newEmail}
        oldEmail={oldEmail}
        request={requestDetails(request)}
        secureUrl={`${brand.url}/auth/forgot-password`}
      />,
      {},
    ),

  organizationInvitation: (
    {
      email,
      url,
      organizationName,
      inviter,
      role,
    }: { email: string; url: string; organizationName: string; inviter: string; role: string },
    _request?: Request,
  ) =>
    send(
      email,
      subject(organizationInvitationText.subject, { inviter, organization: organizationName }),
      <OrganizationInvitationEmail
        brand={brand}
        email={email}
        inviter={inviter}
        organizationName={organizationName}
        role={role.charAt(0).toUpperCase() + role.slice(1)}
        url={url}
      />,
      { url },
    ),

  deleteAccount: ({ email, url }: { email: string; url: string }, request?: Request) =>
    send(
      email,
      subject(deleteAccountText.subject),
      <DeleteAccountEmail
        brand={brand}
        email={email}
        request={requestDetails(request)}
        url={url}
      />,
      { url },
    ),

  passwordChanged: ({ email }: { email: string }, request?: Request) =>
    send(
      email,
      subject(passwordChangedText.subject),
      <PasswordChangedEmail
        brand={brand}
        email={email}
        request={requestDetails(request)}
        resetUrl={`${brand.url}/auth/forgot-password`}
      />,
      {},
    ),

  newSignIn: ({
    email,
    userAgent,
    ip,
  }: {
    email: string;
    userAgent?: string | null;
    ip?: string | null;
  }) =>
    send(
      email,
      subject(newSignInText.subject),
      <NewSignInEmail
        brand={brand}
        devicesUrl={`${brand.url}/settings/security`}
        email={email}
        request={{ ...requestDetails(null, userAgent), ip: ip || undefined }}
      />,
      {},
    ),
};
