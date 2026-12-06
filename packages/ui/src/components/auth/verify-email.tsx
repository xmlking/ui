import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { AuthCard, AuthPrompt } from "@/registry/ui-sdk/components/auth/auth-card";
import { OpenInboxButton } from "@/registry/ui-sdk/components/auth/open-inbox-button";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";
import { useCooldown } from "@/registry/ui-sdk/lib/auth/use-cooldown";

// Kept out of the URL so the address doesn't land in history and server logs.
const STORAGE_KEY = "auth:verify-email";

/** Hands the address to verify to the verify-email view, for its resend button. */
export function rememberEmailToVerify(email: string) {
  sessionStorage.setItem(STORAGE_KEY, email);
}

const subscribe = () => () => {};

/** The address sign up or sign in last asked to verify, from session storage. */
export function useEmailToVerify() {
  return React.useSyncExternalStore(
    subscribe,
    () => sessionStorage.getItem(STORAGE_KEY),
    () => null,
  );
}

const RESEND_SECONDS = 60;

/** Asks the user to open the link better-auth emailed, with a rate-limited resend. */
export function VerifyEmail({ className }: { className?: string }) {
  const { verifyEmail: text } = useLocalization();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const email = useEmailToVerify();
  const cooldown = useCooldown(RESEND_SECONDS, true);

  const resend = useAuthMutation(
    (client, address: string) =>
      client.sendVerificationEmail({
        email: address,
        callbackURL: absoluteURL(paths.callbackTo(redirectTo)),
      }),
    { invalidates: [], successMessage: text.resent, onSuccess: () => cooldown.start() },
  );

  return (
    <AuthCard
      className={className}
      description={email ? format(text.sent, { email }) : text.sentNoEmail}
      footer={
        <AuthPrompt href={paths.link(paths.signIn)} link={text.signIn}>
          {text.alreadyVerified}
        </AuthPrompt>
      }
      title={text.title}
    >
      <OpenInboxButton email={email} />
      {email && (
        <Button
          aria-busy={resend.isPending || undefined}
          disabled={resend.isPending || cooldown.remaining > 0}
          onClick={() => resend.mutate(email)}
          type="button"
          variant="outline"
        >
          {resend.isPending && <Spinner data-icon="inline-start" />}
          {cooldown.remaining > 0
            ? format(text.resendIn, { seconds: cooldown.remaining })
            : text.resend}
        </Button>
      )}
    </AuthCard>
  );
}
