import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** Ask for a link for ada@example.com, then open it from the inbox below the card. */
export default function PasswordResetDemo() {
  return <AuthDemo fake={{ users: [ada] }} path="/auth/forgot-password" />;
}
