import { render } from "react-email";
import { describe, expect, it } from "vite-plus/test";

import {
  DeleteAccountEmail,
  deleteAccountText,
} from "@/registry/ui-sdk/components/auth/emails/delete-account";
import { EmailChangedEmail } from "@/registry/ui-sdk/components/auth/emails/email-changed";
import { duration, fill } from "@/registry/ui-sdk/components/auth/emails/email-layout";
import {
  OrganizationInvitationEmail,
  organizationInvitationText,
} from "@/registry/ui-sdk/components/auth/emails/organization-invitation";
import { MagicLinkEmail, magicLinkText } from "@/registry/ui-sdk/components/auth/emails/magic-link";
import { NewSignInEmail } from "@/registry/ui-sdk/components/auth/emails/new-sign-in";
import { OtpEmail } from "@/registry/ui-sdk/components/auth/emails/otp";
import { ResetPasswordEmail } from "@/registry/ui-sdk/components/auth/emails/reset-password";

const text = (html: string) =>
  new DOMParser().parseFromString(html, "text/html").body.textContent ?? "";

describe("auth emails", () => {
  it("are xmlking/ui by default, and anyone's with a brand", async () => {
    const url = "https://acme.example/verify?token=1";
    const ours = await render(<MagicLinkEmail email="ada@example.com" url={url} />);
    expect(text(ours)).toContain("Sign in to xmlking/ui");
    expect(ours).toContain("#7c3aed");

    const theirs = await render(
      <MagicLinkEmail
        brand={{
          name: "Acme",
          url: "https://acme.example",
          accent: "#0ea5e9",
          logoUrl: "https://acme.example/logo.png",
        }}
        email="ada@example.com"
        url={url}
      />,
    );
    expect(text(theirs)).toContain("Sign in to Acme");
    expect(text(theirs)).not.toContain("xmlking");
    expect(theirs).toContain("#0ea5e9");
    expect(theirs).toContain('src="https://acme.example/logo.png"');
    // The button, and the link written out for when the button doesn't work.
    expect(theirs.split(url).length - 1).toBeGreaterThanOrEqual(2);
  });

  it("takes text overrides and fills the subject", async () => {
    const html = await render(
      <MagicLinkEmail
        email="ada@example.com"
        text={{ title: "Welcome back" }}
        url="https://x.example"
      />,
    );
    expect(text(html)).toContain("Welcome back");
    expect(fill(magicLinkText.subject, { app: "Acme" })).toBe("Your sign-in link for Acme");
  });

  it("shows a code a box per digit, with its purpose and expiry", async () => {
    const html = await render(
      <OtpEmail code="482916" email="ada@example.com" expiresInMinutes={3} purpose="two-factor" />,
    );
    const page = new DOMParser().parseFromString(html, "text/html");
    const digits = [...page.querySelectorAll('table[aria-label="Your code"] td')].map(
      (cell) => cell.textContent,
    );
    expect(digits).toEqual(["4", "8", "2", "9", "1", "6"]);
    expect(page.body.textContent).toContain("Your two-factor code");
    expect(page.body.textContent).toContain("Expires in 3 minutes");
  });

  it("lists only the request details it has, and none without a request", async () => {
    const withDevice = await render(
      <ResetPasswordEmail
        email="ada@example.com"
        request={{ device: "Firefox on Windows" }}
        url="https://x.example"
      />,
    );
    expect(text(withDevice)).toContain("Requested from");
    expect(text(withDevice)).toContain("Firefox on Windows");
    expect(text(withDevice)).not.toContain("IP address");

    const without = await render(
      <ResetPasswordEmail email="ada@example.com" url="https://x.example" />,
    );
    expect(text(without)).not.toContain("Requested from");
  });

  it("marks security alerts in amber", async () => {
    const html = await render(
      <NewSignInEmail devicesUrl="https://x.example/settings/security" email="ada@example.com" />,
    );
    expect(html).toContain("#f59e0b");
    expect(text(html)).toContain("New sign-in to your account");
    expect(text(html)).toContain("ada@example.com");
  });

  it("tells the old address its email changed, from and to, as a security alert", async () => {
    const html = await render(
      <EmailChangedEmail
        newEmail="ada@analytical.engine"
        oldEmail="ada@example.com"
        secureUrl="https://x.example/auth/forgot-password"
      />,
    );
    expect(html).toContain("#f59e0b");
    expect(text(html)).toContain("Your email was changed");
    expect(text(html)).toContain("ada@example.com");
    expect(text(html)).toContain("ada@analytical.engine");
    expect(html).toContain("https://x.example/auth/forgot-password");
  });

  it("confirms deleting an account, with how long the link lasts", async () => {
    const url = "https://x.example/api/auth/delete-user/callback?token=7f3a";
    const html = await render(<DeleteAccountEmail email="ada@example.com" url={url} />);
    expect(text(html)).toContain("Delete your account?");
    expect(text(html)).toContain("Expires in 24 hours");
    expect(html.split(url.replace("&", "&amp;")).length - 1).toBeGreaterThanOrEqual(2);
    expect(fill(deleteAccountText.subject, { app: "Acme" })).toBe(
      "Confirm deleting your Acme account",
    );
  });

  it("invites to an organization, naming who invited and the role", async () => {
    const html = await render(
      <OrganizationInvitationEmail
        email="grace@example.com"
        inviter="Ada Lovelace"
        organizationName="Analytical Engines"
        role="Admin"
        url="https://x.example/auth/accept-invitation?id=1"
      />,
    );
    expect(text(html)).toContain("Join Analytical Engines");
    expect(text(html)).toContain("Ada Lovelace invited you to join Analytical Engines");
    expect(text(html)).toContain("as Admin");
    expect(text(html)).toContain("Expires in 48 hours");
    expect(
      fill(organizationInvitationText.subject, {
        inviter: "Ada",
        organization: "Engines",
        app: "Acme",
      }),
    ).toBe("Ada invited you to Engines on Acme");
  });

  it("says how long things last in words", () => {
    expect(duration(5)).toBe("5 minutes");
    expect(duration(1)).toBe("1 minute");
    expect(duration(60)).toBe("1 hour");
    expect(duration(120)).toBe("2 hours");
  });
});
