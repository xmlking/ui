import { anonymousPlugin } from "@xmlking/ui/components/auth/anonymous/anonymous";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

/** Continue as a guest, then open the menu to sign up and keep the guest's work. */
export default function AnonymousDemo() {
  return <AuthDemo path="/auth/sign-in" plugins={(client) => [anonymousPlugin(client)]} />;
}
