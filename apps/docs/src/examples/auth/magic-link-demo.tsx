import { magicLinkPlugin } from "@xmlking/ui/components/auth/magic-link/magic-link";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

/** Send a link to any address, then open it from the inbox below the card. */
export default function MagicLinkDemo() {
  return <AuthDemo path="/auth/sign-in" plugins={(client) => [magicLinkPlugin(client)]} />;
}
