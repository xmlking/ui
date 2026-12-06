import { passkeyClient } from "@better-auth/passkey/client";
import { emailOtpPlugin } from "@xmlking/ui/components/auth/email-otp/email-otp";
import { magicLinkPlugin } from "@xmlking/ui/components/auth/magic-link/magic-link";
import { passkeyPlugin } from "@xmlking/ui/components/auth/passkey/passkey";
import { twoFactorPlugin } from "@xmlking/ui/components/auth/two-factor/two-factor";
import { usernamePlugin } from "@xmlking/ui/components/auth/username/username";
import {
  emailOTPClient,
  magicLinkClient,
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
  ],
});

// Made once, here: each plugin's views are components, and remaking them would remount them.
export const authPlugins = [
  usernamePlugin(authClient),
  magicLinkPlugin(authClient),
  emailOtpPlugin(authClient),
  passkeyPlugin(authClient),
  twoFactorPlugin(authClient),
];
