import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** Signed in as Ada: open the menu, then sign out and back in. */
export default function UserButtonDemo() {
  return <AuthDemo fake={{ users: [ada], signedInAs: ada.email }} path="/" />;
}
