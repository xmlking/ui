import { FingerprintIcon } from "lucide-react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { LastUsedBadge } from "@/registry/ui-sdk/components/auth/last-used-badge";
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
      className="relative w-full"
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
      <LastUsedBadge method="passkey" />
    </Button>
  );
}

/** Confirms it's the user with a passkey, before a change that needs a fresh session. */
function PasskeyConfirm({
  client,
  onConfirmed,
}: {
  client: PasskeyClient;
  onConfirmed: () => void;
}) {
  const text = useLocalization("passkey", passkeyText);
  const supported = usePasskeySupport();
  // A passkey sign in starts a new session, which is fresh.
  const confirm = useAuthMutation(() => client.signIn.passkey(), { onSuccess: onConfirmed });
  if (!supported) return null;
  return (
    <Button
      aria-busy={confirm.isPending || undefined}
      disabled={confirm.isPending}
      onClick={() => confirm.mutate()}
      type="button"
      variant="outline"
    >
      {confirm.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <FingerprintIcon aria-hidden="true" />
      )}
      {text.confirm}
    </Button>
  );
}

/**
 * Passkeys: a sign-in button, in browsers that support them, and a Passkeys card on the
 * security tab to add and remove them, and a way to confirm it's you before a sensitive change. Pass the client created with `passkeyClient()` from
 * @better-auth/passkey/client.
 */
export function passkeyPlugin(client: PasskeyClient) {
  return defineAuthPlugin({
    id: "passkey",
    signInMethods: [() => <PasskeyButton client={client} />],
    reauthenticateMethods: [
      ({ onConfirmed }) => <PasskeyConfirm client={client} onConfirmed={onConfirmed} />,
    ],
    settings: [{ tab: "security", component: () => <PasskeysCard client={client} /> }],
  });
}
