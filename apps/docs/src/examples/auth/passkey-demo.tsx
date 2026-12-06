import { passkeyPlugin } from "@xmlking/ui/components/auth/passkey/passkey";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  passkeys: ["MacBook"],
};

/** The fake signs Ada in with her passkey; then open Settings, Security to add or remove one. */
export default function PasskeyDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada] }}
      path="/auth/sign-in"
      plugins={(client) => [passkeyPlugin(client)]}
    />
  );
}
