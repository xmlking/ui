import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import * as React from "react";

import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { takeReauthenticatingUser, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * Signs out, drops every cached auth query so nothing of the old user lingers, and goes to
 * sign in.
 */
export function useSignOut() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const paths = useAuthPaths();
  return useAuthMutation((client) => client.signOut(), {
    invalidates: [],
    onSuccess: async () => {
      // Signing out on purpose, like "Not you?" while signing in again, ends that confirmation.
      takeReauthenticatingUser();
      // Leave first: a page that needs a session, like settings, would otherwise see it go and
      // send the user to sign in itself, racing this navigation.
      await navigate({ href: paths.signIn, replace: true });
      queryClient.removeQueries({ queryKey: authKeys.all });
      queryClient.setQueryData(authKeys.session(), null);
    },
  });
}

/** The sign-out route: signs out as soon as it opens, for "Sign out" links. */
export function SignOut({ className }: { className?: string }) {
  const { signOut: text } = useLocalization();
  const signOut = useSignOut();
  const { mutate } = signOut;
  const started = React.useRef(false);

  React.useEffect(() => {
    // Effects run twice in development's Strict Mode; sign out once.
    if (started.current) return;
    started.current = true;
    mutate();
  }, [mutate]);

  return (
    <output className={className} aria-live="polite">
      <Spinner aria-hidden="true" className="mx-auto" />
      <span className="sr-only">{text.signingOut}</span>
    </output>
  );
}
