import { defineSuite } from "../../../scripts/suite";

/** The auth suite: Better Auth views on TanStack Query, Form and Router. Read by scripts/build-registry.ts. */
export default defineSuite({
  core: {
    name: "auth",
    title: "Auth",
    description:
      "Better Auth views on TanStack Query, Form and Router: sign in, sign up, forgot and reset password, verify email, sign out, social buttons and the user menu, with AuthProvider, session and mutation hooks, error messages for better-auth's codes, overridable text and the plugin type.",
    files: [
      "auth-card.tsx",
      "auth-form.tsx",
      "auth-view.tsx",
      "forgot-password.tsx",
      "provider-buttons.tsx",
      "provider-icons.tsx",
      "reset-password.tsx",
      "sign-in.tsx",
      "sign-out.tsx",
      "sign-up.tsx",
      "user-avatar.tsx",
      "user-button.tsx",
      "verify-email.tsx",
    ],
    lib: [
      "auth-client.ts",
      "auth-provider.tsx",
      "errors.ts",
      "localization.ts",
      "paths.ts",
      "plugin.ts",
      "queries.ts",
      "use-cooldown.ts",
    ],
    docs: "Wrap your app in <AuthProvider client={authClient}>, inside its QueryClientProvider and TanStack Router, then render <AuthView view={params.view} /> from an /auth/$view route.",
  },
  items: {
    "auth-settings": {
      title: "Auth Settings",
      description:
        "Account settings on TanStack Query, Form and Table: name, email, password, signed-in devices and connected accounts, in Account and Security tabs that plugins can add cards to.",
      files: [
        "settings/settings-view.tsx",
        "settings/settings-card.tsx",
        "settings/update-name-card.tsx",
        "settings/change-email-card.tsx",
        "settings/change-password-card.tsx",
        "settings/sessions-card.tsx",
        "settings/linked-accounts-card.tsx",
      ],
    },
    "auth-magic-link": {
      title: "Auth Magic Link",
      description:
        "Passwordless sign in by emailed link, for better-auth's magic link plugin: a sign-in button and a view that sends the link.",
      files: ["magic-link/magic-link.tsx", "magic-link/magic-link-client.ts"],
    },
    "auth-email-otp": {
      title: "Auth Email OTP",
      description:
        "Passwordless sign in by emailed one-time code, for better-auth's email OTP plugin: a sign-in button and a view that sends the code, then takes it.",
      files: ["email-otp/email-otp.tsx", "email-otp/email-otp-client.ts"],
    },
    "auth-username": {
      title: "Auth Username",
      description:
        "Usernames, for better-auth's username plugin: sign in with a username or an email, and pick a username at sign up, checked as it's typed.",
      files: ["username/username.tsx", "username/username-client.ts"],
    },
    "auth-passkey": {
      title: "Auth Passkey",
      description:
        "Passkeys, for @better-auth/passkey: a sign-in button in browsers that support them and a settings card to add and remove them.",
      files: ["passkey/passkey.tsx", "passkey/passkeys-card.tsx", "passkey/passkey-client.ts"],
    },
    "auth-emails": {
      title: "Auth Emails",
      description:
        "react-email templates for every email the auth suite's server sends: verify email, reset password, magic link, one-time code, email change, plus password-changed and new sign-in alerts. One brand object restyles them all.",
      files: [
        "emails/email-layout.tsx",
        "emails/email-verification.tsx",
        "emails/reset-password.tsx",
        "emails/magic-link.tsx",
        "emails/otp.tsx",
        "emails/email-change.tsx",
        "emails/password-changed.tsx",
        "emails/new-sign-in.tsx",
      ],
    },
    "auth-two-factor": {
      title: "Auth Two-Factor",
      description:
        "Two-factor authentication, for better-auth's two-factor plugin: the code step after signing in (authenticator app, emailed code or backup code) and a settings card that sets it up with a QR code.",
      files: [
        "two-factor/two-factor.tsx",
        "two-factor/two-factor-card.tsx",
        "two-factor/two-factor-form.tsx",
        "two-factor/two-factor-client.ts",
        "two-factor/qr-code.tsx",
      ],
    },
  },
});
