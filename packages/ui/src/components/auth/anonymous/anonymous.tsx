import { UserRoundIcon } from "lucide-react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import type { AnonymousClient } from "@/registry/ui-sdk/components/auth/anonymous/anonymous-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useFinishSignIn } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export const anonymousText = {
  button: "Continue as guest",
};

function GuestButton({ client }: { client: AnonymousClient }) {
  const text = useLocalization("anonymous", anonymousText);
  const finishSignIn = useFinishSignIn();
  const signIn = useAuthMutation(() => client.signIn.anonymous(), {
    onSuccess: (data) => finishSignIn(data),
  });
  return (
    <Button
      aria-busy={signIn.isPending || undefined}
      className="w-full"
      disabled={signIn.isPending}
      onClick={() => signIn.mutate()}
      type="button"
      variant="ghost"
    >
      {signIn.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <UserRoundIcon aria-hidden="true" />
      )}
      {text.button}
    </Button>
  );
}

/**
 * Guests, for better-auth's anonymous plugin: "Continue as guest" under the sign-in form. A guest
 * sees Sign up in the user menu; signing up or in links what they did to the real account,
 * through the server's `onLinkAccount`. Pass the client created with `anonymousClient()`.
 */
export function anonymousPlugin(client: AnonymousClient) {
  return defineAuthPlugin({
    id: "anonymous",
    signInMethods: [() => <GuestButton client={client} />],
  });
}
