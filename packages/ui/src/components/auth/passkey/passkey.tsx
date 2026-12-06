import { FingerprintIcon } from "lucide-react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import type { PasskeyClient } from "@/registry/ui-sdk/components/auth/passkey/passkey-client";
import {
  PasskeysCard,
  passkeyText,
  usePasskeySupport,
} from "@/registry/ui-sdk/components/auth/passkey/passkeys-card";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useFinishSignIn } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

function PasskeyButton({ client }: { client: PasskeyClient }) {
  const text = useLocalization("passkey", passkeyText);
  const finishSignIn = useFinishSignIn();
  const supported = usePasskeySupport();
  const signIn = useAuthMutation(() => client.signIn.passkey(), {
    onSuccess: (data) => finishSignIn(data),
  });
  if (!supported) return null;
  return (
    <Button
      aria-busy={signIn.isPending || undefined}
      className="w-full"
      disabled={signIn.isPending}
      onClick={() => signIn.mutate()}
      type="button"
      variant="outline"
    >
      {signIn.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <FingerprintIcon aria-hidden="true" />
      )}
      {text.signIn}
    </Button>
  );
}

/**
 * Passkeys: a sign-in button, in browsers that support them, and a Passkeys card on the
 * security tab to add and remove them. Pass the client created with `passkeyClient()` from
 * @better-auth/passkey/client.
 */
export function passkeyPlugin(client: PasskeyClient) {
  return defineAuthPlugin({
    id: "passkey",
    signInMethods: [() => <PasskeyButton client={client} />],
    settings: [{ tab: "security", component: () => <PasskeysCard client={client} /> }],
  });
}
