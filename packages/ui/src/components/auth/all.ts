// Every item of the auth suite, from one module. Installing `auth-all` installs the core,
// settings, emails and every plugin; import plugins from here or from their own files.
export { agentAuthPlugin } from "@/registry/ui-sdk/components/auth/agent-auth/agent-auth";
export { adminPlugin, ImpersonationBanner } from "@/registry/ui-sdk/components/auth/admin/admin";
export { adminOrganizationPlugin } from "@/registry/ui-sdk/components/auth/admin/admin-organizations";
export { anonymousPlugin } from "@/registry/ui-sdk/components/auth/anonymous/anonymous";
export { apiKeyPlugin } from "@/registry/ui-sdk/components/auth/api-key/api-key";
export { billingPlugin } from "@/registry/ui-sdk/components/auth/billing/billing";
export { deviceAuthorizationPlugin } from "@/registry/ui-sdk/components/auth/device-authorization/device-authorization";
export { emailOtpPlugin } from "@/registry/ui-sdk/components/auth/email-otp/email-otp";
export { lastLoginMethodPlugin } from "@/registry/ui-sdk/components/auth/last-login-method/last-login-method";
export { magicLinkPlugin } from "@/registry/ui-sdk/components/auth/magic-link/magic-link";
export { multiSessionPlugin } from "@/registry/ui-sdk/components/auth/multi-session/multi-session";
export { organizationPlugin } from "@/registry/ui-sdk/components/auth/organization/organization";
export { passkeyPlugin } from "@/registry/ui-sdk/components/auth/passkey/passkey";
export { SettingsView } from "@/registry/ui-sdk/components/auth/settings/settings-view";
export { twoFactorPlugin } from "@/registry/ui-sdk/components/auth/two-factor/two-factor";
export { usernamePlugin } from "@/registry/ui-sdk/components/auth/username/username";
// The emails render on the server: only a type here, so they stay out of client bundles.
export type { EmailBrand } from "@/registry/ui-sdk/components/auth/emails/email-layout";
