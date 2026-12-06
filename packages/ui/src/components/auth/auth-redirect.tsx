import { useRouterState } from "@tanstack/react-router";
import { cn } from "cn";
import * as React from "react";

import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { RouterRedirect } from "@/registry/ui-sdk/components/auth/auth-card";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { safeRedirect, useAuthPaths, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { useSession } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * Sends a signed-in user to the `redirect` param with a full page load, for targets outside
 * the router, like an API route that reads the session cookie. Signed-out users sign in first
 * and come back here. Only paths on this site are followed.
 */
export function AuthRedirect({ className }: { className?: string }) {
  const { authResult: text } = useLocalization();
  const paths = useAuthPaths();
  const session = useSession();
  const here = useRouterState({ select: (state) => state.location.href });
  const target = safeRedirect(useSearchParam("redirect"), "/");
  const signedIn = Boolean(session.data);

  React.useEffect(() => {
    if (signedIn) window.location.replace(target);
  }, [signedIn, target]);

  if (!session.isPending && !session.data) {
    return <RouterRedirect href={`${paths.signIn}?${new URLSearchParams({ redirect: here })}`} />;
  }
  return (
    <p
      aria-live="polite"
      className={cn("flex items-center gap-2 text-sm text-muted-foreground", className)}
    >
      <Spinner />
      {text.redirecting}
    </p>
  );
}
