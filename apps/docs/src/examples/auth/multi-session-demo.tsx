import { multiSessionPlugin } from "@xmlking/ui/components/auth/multi-session/multi-session";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };

/**
 * Signed in as Ada. Open the menu, Switch account, Add an account, and sign in as Grace
 * (compiler-1952) to switch between the two.
 */
export default function MultiSessionDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada, grace], signedInAs: ada.email }}
      path="/"
      plugins={(client) => [multiSessionPlugin(client)]}
    />
  );
}
