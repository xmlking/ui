import { passkeyClient } from "@better-auth/passkey/client";
import {
  emailOTPClient,
  magicLinkClient,
  twoFactorClient,
  usernameClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import { expect, test } from "vite-plus/test";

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
  expect([magicLink, emailOtp, username, passkey, twoFactor]).toHaveLength(5);
});

test("the fake implements every plugin", () => {
  const fake: MagicLinkClient & EmailOTPClient & UsernameClient & PasskeyClient & TwoFactorClient =
    createFakeAuthClient();
  expect(typeof fake.twoFactor.verifyTotp).toBe("function");
});
