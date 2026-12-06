import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CircleCheckIcon, CircleXIcon } from "lucide-react";
import * as React from "react";

import { buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { AuthCard, RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useAuthPaths, useRedirectTo, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * What went wrong, from better-auth's `?error=<code>` (and `error_description`): point its
 * `onAPIError.errorURL` at this view to replace better-auth's own error page.
 */
export function AuthError({ className }: { className?: string }) {
  const { authResult: text, errors } = useLocalization();
  const paths = useAuthPaths();
  const code = useSearchParam("error");
  const description = useSearchParam("error_description");
  return (
    <AuthCard
      className={className}
      description={(code && errors[code.toUpperCase()]) || description || text.errorDescription}
      title={
        <span className="flex items-center gap-2">
          <CircleXIcon aria-hidden="true" className="size-5 shrink-0 text-destructive" />
          {text.errorTitle}
        </span>
      }
    >
      <RouterLink className={buttonVariants()} href={paths.link(paths.signIn)}>
        {text.signIn}
      </RouterLink>
    </AuthCard>
  );
}

function Continue({ className }: { className?: string }) {
  const { authResult: text } = useLocalization();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const redirectTo = useRedirectTo();
  const started = React.useRef(false);
  React.useEffect(() => {
    if (started.current) return;
    started.current = true;
    // The server just changed the session, like verifying the email; read it again first.
    void queryClient
      .invalidateQueries({ queryKey: authKeys.all })
      .then(() => navigate({ href: redirectTo, replace: true }));
  }, [navigate, queryClient, redirectTo]);
  return (
    <AuthCard
      className={className}
      description={
        <span className="flex items-center gap-2">
          <Spinner />
          {text.callbackDescription}
        </span>
      }
      title={
        <span className="flex items-center gap-2">
          <CircleCheckIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
          {text.callbackTitle}
        </span>
      }
    />
  );
}

/**
 * Where better-auth's emailed links and redirects land, as their `callbackURL`: it refreshes
 * the session and continues to the `redirect` param, or shows the `?error=` they came back with.
 */
export function AuthCallback({ className }: { className?: string }) {
  const error = useSearchParam("error");
  return error ? <AuthError className={className} /> : <Continue className={className} />;
}
