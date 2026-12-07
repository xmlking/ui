import { defineSuite } from "../../../scripts/suite";

/** The auth suite: Better Auth views on TanStack Query, Form and Router. Read by scripts/build-registry.ts. */
export default defineSuite({
  core: {
    name: "auth",
    title: "Auth",
    description:
      "Better Auth views on TanStack Query, Form and Router: sign in, sign up (with typed additional fields and a password strength meter), forgot and reset password, verify email with open-your-inbox links, sign out, error, callback and redirect views, social buttons, a captcha slot and the user menu with a theme switch and guest accounts, with AuthProvider, session and mutation hooks, error messages for better-auth's codes, overridable text and the plugin type.",
    files: [
      "additional-field.tsx",
      "auth-card.tsx",
      "auth-dialog.tsx",
      "auth-form.tsx",
      "auth-redirect.tsx",
      "auth-result.tsx",
      "auth-view.tsx",
      "captcha.tsx",
      "forgot-password.tsx",
      "last-used-badge.tsx",
      "open-inbox-button.tsx",
      "password-strength.tsx",
      "provider-buttons.tsx",
      "provider-icons.tsx",
      "reset-password.tsx",
      "sign-in.tsx",
      "sign-out.tsx",
      "sign-up.tsx",
      "theme-menu.tsx",
      "user-avatar.tsx",
      "user-button.tsx",
      "verify-email.tsx",
    ],
    lib: [
      "auth-client.ts",
      "auth-provider.tsx",
      "errors.ts",
      "fields.ts",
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
        "Account settings on TanStack Query, Form and Table: avatar (crop and upload), name, email, additional fields, appearance, delete account, password, signed-in devices and connected accounts, in Account and Security tabs that plugins can add cards to. Asks the user to confirm it's them when better-auth wants a fresh session.",
      files: [
        "settings/settings-view.tsx",
        "settings/settings-card.tsx",
        "settings/fresh-session.tsx",
        "settings/change-avatar-card.tsx",
        "settings/update-name-card.tsx",
        "settings/change-email-card.tsx",
        "settings/profile-card.tsx",
        "settings/appearance-card.tsx",
        "settings/delete-account-card.tsx",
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
        "Emailed one-time codes, for better-auth's email OTP plugin: passwordless sign in, and as options, codes instead of links to verify the email, reset the password and change the email.",
      files: [
        "email-otp/email-otp.tsx",
        "email-otp/email-otp-flows.tsx",
        "email-otp/otp-form.tsx",
        "email-otp/email-otp-client.ts",
      ],
    },
    "auth-username": {
      title: "Auth Username",
      description:
        "Usernames, for better-auth's username plugin: sign in with a username or an email, pick a username at sign up and change it in settings, checked as it's typed.",
      files: ["username/username.tsx", "username/username-card.tsx", "username/username-client.ts"],
    },
    "auth-passkey": {
      title: "Auth Passkey",
      description:
        "Passkeys, for @better-auth/passkey: a sign-in button in browsers that support them, a settings card to add, rename and remove them, and a way to confirm it's you before a sensitive change.",
      files: ["passkey/passkey.tsx", "passkey/passkeys-card.tsx", "passkey/passkey-client.ts"],
    },
    "auth-last-login-method": {
      title: "Auth Last Login Method",
      description:
        'A "Last used" badge on the sign-in method this device used last, for better-auth\'s last login method plugin.',
      files: [
        "last-login-method/last-login-method.tsx",
        "last-login-method/last-login-method-client.ts",
      ],
    },
    "auth-anonymous": {
      title: "Auth Anonymous",
      description:
        "Guests, for better-auth's anonymous plugin: Continue as guest under the sign-in form, then sign up to keep their work.",
      files: ["anonymous/anonymous.tsx", "anonymous/anonymous-client.ts"],
    },
    "auth-multi-session": {
      title: "Auth Multi-Session",
      description:
        "Several accounts on one device, for better-auth's multi-session plugin: switch and add accounts from the user menu, and a settings card to switch or sign out one.",
      files: ["multi-session/multi-session.tsx", "multi-session/multi-session-client.ts"],
    },
    "auth-organization": {
      title: "Auth Organization",
      description:
        "Organizations, for better-auth's organization plugin: a switcher in the user menu, settings tabs to create, join and manage them (profile and logo, members in a TanStack Table with roles, bulk removal and pages, invitations, leaving and deleting), an accept-invitation view, and as options, teams with a team switcher and custom roles.",
      files: [
        "organization/organization.tsx",
        "organization/organizations-tab.tsx",
        "organization/organization-tab.tsx",
        "organization/organization-teams.tsx",
        "organization/organization-roles.tsx",
        "organization/organization-shared.tsx",
        "organization/organization-queries.ts",
        "organization/organization-text.ts",
        "organization/organization-client.ts",
        "organization/slug.ts",
      ],
    },
    "auth-api-key": {
      title: "Auth API Key",
      description:
        "API keys, for @better-auth/api-key: a settings card to create keys (the secret shown once, with copy), rename, disable and delete them, with expiry and last use, and as an option, the active organization's keys on its Organization tab.",
      files: ["api-key/api-key.tsx", "api-key/api-keys-card.tsx", "api-key/api-key-client.ts"],
    },
    "auth-admin": {
      title: "Auth Admin",
      description:
        "Users, for better-auth's admin plugin: an Admin settings tab for admins only, with every user in a searchable, paged table to create them, change roles, set passwords, sign them out everywhere, ban (for a while or until lifted), impersonate and delete them, plus an impersonation banner and a Stop impersonating menu item.",
      files: ["admin/admin.tsx", "admin/admin-users.tsx", "admin/admin-client.ts"],
    },
    "auth-admin-organization": {
      title: "Auth Admin Organization",
      description:
        "Every organization, for admins: an Organizations page on the Admin tab, next to Users, to list and search them all, create one for an owner by email without joining it, edit its name, slug and logo, and delete it after typing its name. Ships the adminOrganization() better-auth server plugin and its client.",
      files: ["admin/admin-organizations.tsx", "admin/admin-organizations-client.ts"],
      lib: ["admin-organization-plugin.ts", "admin-organization-client-plugin.ts"],
    },
    "auth-agent-auth": {
      title: "Auth Agent Auth",
      description:
        "AI agents, for @better-auth/agent-auth: an agent view where the user allows some or all of what an agent asks, or denies it (with a passkey for capabilities that need one), and an Agents card on the security tab to revoke what each agent may do.",
      files: ["agent-auth/agent-auth.tsx", "agent-auth/agent-auth-client.ts"],
    },
    "auth-billing": {
      title: "Auth Billing",
      description:
        "Subscriptions, for @better-auth/stripe: a Billing settings tab with the current plan (renewal, Stripe's billing portal, cancel at the period's end or keep it) and the plans to choose from, monthly or yearly, through Stripe Checkout.",
      files: ["billing/billing.tsx", "billing/billing-client.ts"],
    },
    "auth-device-authorization": {
      title: "Auth Device Authorization",
      description:
        "Sign in on TVs and CLIs, for better-auth's device authorization plugin: a device view where the user signs in, enters the code the device shows (or follows its link), and approves or denies it.",
      files: [
        "device-authorization/device-authorization.tsx",
        "device-authorization/device-authorization-client.ts",
      ],
    },
    "auth-emails": {
      title: "Auth Emails",
      description:
        "react-email templates for every email the auth suite's server sends: verify email, reset password, magic link, one-time code, email change, delete account, organization invitation, plus password-changed, email-changed and new sign-in alerts. One brand object restyles them all.",
      files: [
        "emails/email-layout.tsx",
        "emails/email-verification.tsx",
        "emails/reset-password.tsx",
        "emails/magic-link.tsx",
        "emails/otp.tsx",
        "emails/email-change.tsx",
        "emails/email-changed.tsx",
        "emails/delete-account.tsx",
        "emails/organization-invitation.tsx",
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
  bundle: {
    name: "auth-all",
    title: "Auth (everything)",
    description:
      "The whole auth suite at once: the core, settings, emails and every plugin item, with components/auth/all.ts re-exporting each plugin factory.",
    file: "all.ts",
    target: "all.ts",
    docs: "Every plugin still needs its better-auth server and client plugins, and some their own packages (like @better-auth/passkey and @better-auth/api-key): see each plugin's page.",
  },
});
