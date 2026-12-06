import { passkeyClient } from "@better-auth/passkey/client";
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
  anonymousClient,
  emailOTPClient,
  lastLoginMethodClient,
  magicLinkClient,
  multiSessionClient,
  organizationClient,
  twoFactorClient,
  usernameClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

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
  organizationPlugin(authClient, { teams: true, roles: true }),
];
