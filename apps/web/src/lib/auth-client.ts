import { agentAuthClient } from "@better-auth/agent-auth/client";
import { apiKeyClient } from "@better-auth/api-key/client";
import { agentAuthPlugin } from "@xmlking/ui/components/auth/agent-auth/agent-auth";
import { passkeyClient } from "@better-auth/passkey/client";
import { stripeClient } from "@better-auth/stripe/client";
import { billingPlugin } from "@xmlking/ui/components/auth/billing/billing";
import { apiKeyPlugin } from "@xmlking/ui/components/auth/api-key/api-key";
import { adminPlugin } from "@xmlking/ui/components/auth/admin/admin";
import { adminOrganizationPlugin } from "@xmlking/ui/components/auth/admin/admin-organizations";
import { adminOrganizationClient } from "@xmlking/ui/lib/auth/admin-organization-client-plugin";
import { deviceAuthorizationPlugin } from "@xmlking/ui/components/auth/device-authorization/device-authorization";
import { anonymousPlugin } from "@xmlking/ui/components/auth/anonymous/anonymous";
import { emailOtpPlugin } from "@xmlking/ui/components/auth/email-otp/email-otp";
import { lastLoginMethodPlugin } from "@xmlking/ui/components/auth/last-login-method/last-login-method";
import { magicLinkPlugin } from "@xmlking/ui/components/auth/magic-link/magic-link";
import { multiSessionPlugin } from "@xmlking/ui/components/auth/multi-session/multi-session";
import { organizationPlugin } from "@xmlking/ui/components/auth/organization/organization";
import { passkeyPlugin } from "@xmlking/ui/components/auth/passkey/passkey";
import { twoFactorPlugin } from "@xmlking/ui/components/auth/two-factor/two-factor";
import { usernamePlugin } from "@xmlking/ui/components/auth/username/username";
import {
  adminClient,
  anonymousClient,
  deviceAuthorizationClient,
  emailOTPClient,
  lastLoginMethodClient,
  magicLinkClient,
  multiSessionClient,
  organizationClient,
  twoFactorClient,
  usernameClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import type { User } from "@xmlking/ui/lib/auth/auth-client";

export const authClient = createAuthClient({
  plugins: [
    usernameClient(),
    magicLinkClient(),
    emailOTPClient(),
    twoFactorClient(),
    passkeyClient(),
    anonymousClient(),
    multiSessionClient(),
    lastLoginMethodClient(),
    organizationClient({ teams: { enabled: true }, dynamicAccessControl: { enabled: true } }),
    apiKeyClient(),
    adminClient(),
    adminOrganizationClient(),
    deviceAuthorizationClient(),
    agentAuthClient(),
    stripeClient({ subscription: true }),
  ],
});

// Made once, here: each plugin's views are components, and remaking them would remount them.
export const authPlugins = [
  usernamePlugin(authClient),
  magicLinkPlugin(authClient),
  // Codes, not links, to reset a password and change the email.
  emailOtpPlugin(authClient, { forgotPassword: true, changeEmail: true }),
  passkeyPlugin(authClient),
  twoFactorPlugin(authClient),
  anonymousPlugin(authClient),
  multiSessionPlugin(authClient),
  lastLoginMethodPlugin(authClient),
  organizationPlugin(authClient, {
    teams: true,
    roles: true,
    // Like the server's allowUserToCreateOrganization: only admins.
    canCreate: (user: User & { role?: string | null }) =>
      (user.role ?? "").split(",").includes("admin"),
  }),
  apiKeyPlugin(authClient, { organization: true }),
  adminPlugin(authClient),
  adminOrganizationPlugin(authClient),
  deviceAuthorizationPlugin(authClient),
  agentAuthPlugin(authClient),
  // The plans to show; the server's stripe() has their Stripe price IDs, from .env.
  billingPlugin(authClient, {
    plans: [
      {
        name: "pro",
        title: "Pro",
        description: "Everything, for one person.",
        prices: { month: 1200, year: 12000 },
        features: ["Unlimited organizations", "API keys for every app", "Priority support"],
      },
    ],
  }),
];
