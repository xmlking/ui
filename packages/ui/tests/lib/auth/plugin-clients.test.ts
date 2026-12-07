import { agentAuthClient } from "@better-auth/agent-auth/client";
import { stripeClient } from "@better-auth/stripe/client";
import { apiKeyClient } from "@better-auth/api-key/client";
import { passkeyClient } from "@better-auth/passkey/client";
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
import { expect, test } from "vite-plus/test";

import type { DeviceAuthorizationClient } from "@/registry/ui-sdk/components/auth/device-authorization/device-authorization-client";
import type { AdminOrganizationClient } from "@/registry/ui-sdk/components/auth/admin/admin-organizations-client";
import { adminOrganizationClient } from "@/registry/ui-sdk/lib/auth/admin-organization-client-plugin";
import type { BillingClient } from "@/registry/ui-sdk/components/auth/billing/billing-client";
import type { AgentAuthClient } from "@/registry/ui-sdk/components/auth/agent-auth/agent-auth-client";
import type { AdminClient } from "@/registry/ui-sdk/components/auth/admin/admin-client";
import type { ApiKeyClient } from "@/registry/ui-sdk/components/auth/api-key/api-key-client";
import type { AnonymousClient } from "@/registry/ui-sdk/components/auth/anonymous/anonymous-client";
import type { LastLoginMethodClient } from "@/registry/ui-sdk/components/auth/last-login-method/last-login-method-client";
import type { MultiSessionClient } from "@/registry/ui-sdk/components/auth/multi-session/multi-session-client";
import type {
  OrganizationClient,
  OrganizationRolesClient,
  OrganizationTeamsClient,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import type { EmailOTPClient } from "@/registry/ui-sdk/components/auth/email-otp/email-otp-client";
import type { MagicLinkClient } from "@/registry/ui-sdk/components/auth/magic-link/magic-link-client";
import type { PasskeyClient } from "@/registry/ui-sdk/components/auth/passkey/passkey-client";
import type { TwoFactorClient } from "@/registry/ui-sdk/components/auth/two-factor/two-factor-client";
import type { UsernameClient } from "@/registry/ui-sdk/components/auth/username/username-client";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

test("real clients with each client plugin satisfy the plugin contracts", () => {
  // The assignments are the test: they fail to typecheck if a contract drifts from better-auth.
  const baseURL = "http://localhost:3000";
  const magicLink: MagicLinkClient = createAuthClient({ baseURL, plugins: [magicLinkClient()] });
  const emailOtp: EmailOTPClient = createAuthClient({ baseURL, plugins: [emailOTPClient()] });
  const username: UsernameClient = createAuthClient({ baseURL, plugins: [usernameClient()] });
  const passkey: PasskeyClient = createAuthClient({ baseURL, plugins: [passkeyClient()] });
  const twoFactor: TwoFactorClient = createAuthClient({ baseURL, plugins: [twoFactorClient()] });
  const anonymous: AnonymousClient = createAuthClient({ baseURL, plugins: [anonymousClient()] });
  const lastLoginMethod: LastLoginMethodClient = createAuthClient({
    baseURL,
    plugins: [lastLoginMethodClient()],
  });
  const multiSession: MultiSessionClient = createAuthClient({
    baseURL,
    plugins: [multiSessionClient()],
  });
  const organization: OrganizationClient = createAuthClient({
    baseURL,
    plugins: [organizationClient()],
  });
  const teams: OrganizationTeamsClient = createAuthClient({
    baseURL,
    plugins: [organizationClient({ teams: { enabled: true } })],
  });
  const roles: OrganizationRolesClient = createAuthClient({
    baseURL,
    plugins: [organizationClient({ dynamicAccessControl: { enabled: true } })],
  });
  const device: DeviceAuthorizationClient = createAuthClient({
    baseURL,
    plugins: [deviceAuthorizationClient()],
  });
  const adminOrganization: AdminOrganizationClient = createAuthClient({
    baseURL,
    plugins: [adminOrganizationClient()],
  });
  const billing: BillingClient = createAuthClient({
    baseURL,
    plugins: [stripeClient({ subscription: true })],
  });
  const agentAuth: AgentAuthClient = createAuthClient({ baseURL, plugins: [agentAuthClient()] });
  const admin: AdminClient = createAuthClient({ baseURL, plugins: [adminClient()] });
  const apiKey: ApiKeyClient = createAuthClient({ baseURL, plugins: [apiKeyClient()] });
  expect([
    billing,
    agentAuth,
    adminOrganization,
    device,
    admin,
    apiKey,
    organization,
    teams,
    roles,
    magicLink,
    emailOtp,
    username,
    passkey,
    twoFactor,
    anonymous,
    lastLoginMethod,
    multiSession,
  ]).toHaveLength(17);
});

test("the fake implements every plugin", () => {
  const fake: MagicLinkClient &
    EmailOTPClient &
    UsernameClient &
    PasskeyClient &
    TwoFactorClient &
    AnonymousClient &
    LastLoginMethodClient &
    MultiSessionClient &
    OrganizationTeamsClient &
    OrganizationRolesClient &
    ApiKeyClient &
    AdminClient &
    AdminOrganizationClient &
    DeviceAuthorizationClient &
    AgentAuthClient &
    BillingClient = createFakeAuthClient();
  expect(typeof fake.twoFactor.verifyTotp).toBe("function");
});
