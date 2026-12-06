import { useIsMutating } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { cn } from "cn";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { LastUsedBadge } from "@/registry/ui-sdk/components/auth/last-used-badge";
import { ProviderIcon, providerName } from "@/registry/ui-sdk/components/auth/provider-icons";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * Signs in with one social provider. better-auth sends the browser to the provider and back to
 * the page the user came for; a failure comes back to sign in with an `error` param.
 */
export function ProviderButton({
  provider,
  compact = false,
  className,
}: {
  provider: string;
  /** Just the provider's name, for a grid of several. */
  compact?: boolean;
  className?: string;
}) {
  const { social } = useLocalization();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  const busy = useIsMutating({ mutationKey: authKeys.all }) > 0;
  const signIn = useAuthMutation(
    (client) =>
      client.signIn.social({
        provider,
        callbackURL: absoluteURL(redirectTo),
        errorCallbackURL: absoluteURL(paths.link(paths.signIn)),
      }),
    {
      onSuccess: async ({ redirect }) => {
        if (!redirect) await navigate({ href: redirectTo });
      },
    },
  );
  // Stays busy while the browser leaves for the provider.
  const leaving = signIn.isPending || signIn.data?.redirect === true;
  const name = providerName(provider);

  return (
    <Button
      aria-busy={leaving || undefined}
      className={cn("relative", className)}
      disabled={busy || leaving}
      onClick={() => signIn.mutate()}
      type="button"
      variant="outline"
    >
      {leaving ? <Spinner data-icon="inline-start" /> : <ProviderIcon provider={provider} />}
      {compact ? name : format(social.continueWith, { provider: name })}
      <LastUsedBadge method={provider} />
    </Button>
  );
}

/** A button for each of `socialProviders`: stacked for one or two, a grid for more. */
export function ProviderButtons({ className }: { className?: string }) {
  const { socialProviders } = useAuth();
  if (socialProviders.length === 0) return null;
  const compact = socialProviders.length > 2;
  return (
    <div className={cn("grid gap-2", compact && "grid-cols-2", className)}>
      {socialProviders.map((provider) => (
        <ProviderButton compact={compact} key={provider} provider={provider} />
      ))}
    </div>
  );
}
