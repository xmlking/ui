import { twoFactorPlugin } from "@xmlking/ui/components/auth/two-factor/two-factor";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  twoFactor: true,
};

/** Sign in as ada@example.com with analytical-engine; the authenticator code is 424242. */
export default function TwoFactorDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada] }}
      path="/auth/sign-in"
      plugins={(client) => [twoFactorPlugin(client)]}
    />
  );
}
