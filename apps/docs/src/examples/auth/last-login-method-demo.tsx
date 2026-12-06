import { lastLoginMethodPlugin } from "@xmlking/ui/components/auth/last-login-method/last-login-method";
import { magicLinkPlugin } from "@xmlking/ui/components/auth/magic-link/magic-link";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** This "device" last signed in with GitHub. Sign in another way and sign out to see it move. */
export default function LastLoginMethodDemo() {
  return (
    <AuthDemo
      fake={{ users: [{ ...ada, providers: ["github"] }], lastLoginMethod: "github" }}
      path="/auth/sign-in"
      plugins={(client) => [lastLoginMethodPlugin(client), magicLinkPlugin(client)]}
      socialProviders={["github", "google"]}
    />
  );
}
