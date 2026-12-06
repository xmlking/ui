import { useRouterState } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { ProviderIcon, providerName } from "@/registry/ui-sdk/components/auth/provider-icons";
import { useFreshSession } from "@/registry/ui-sdk/components/auth/settings/fresh-session";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { LinkedAccount } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAccounts, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

function ProviderRow({ provider, account }: { provider: string; account?: LinkedAccount }) {
  const { localization } = useAuth();
  const { accountsCard: text } = useLocalization();
  const fresh = useFreshSession();
  const href = useRouterState({ select: (state) => state.location.href });
  const name = providerName(provider);

  const link = useAuthMutation(
    // better-auth sends the browser to the provider and back to this page.
    (client) => client.linkSocial({ provider, callbackURL: absoluteURL(href) }),
    { invalidates: [authKeys.accounts()] },
  );
  const unlink = useAuthMutation(
    (client, accountId: string) => client.unlinkAccount({ accountId }),
    {
      invalidates: [authKeys.accounts()],
      successMessage: format(text.unlinked, { provider: name }),
      toastErrors: false,
      // better-auth only unlinks from a fresh session.
      onError: (error, accountId) => {
        if (!fresh.confirm(error, () => unlink.mutate(accountId))) {
          toast.error(errorMessage(error, localization));
        }
      },
    },
  );
  const busy = link.isPending || link.data?.redirect === true || unlink.isPending;

  return (
    <li className="flex flex-col gap-3 py-3">
      <div className="flex items-center gap-3">
        <ProviderIcon className="size-5 shrink-0" provider={provider} />
        <span className="flex-1 font-medium">{name}</span>
        {account && <Badge variant="secondary">{text.connected}</Badge>}
        <Button
          aria-busy={busy || undefined}
          aria-label={format(account ? text.unlinkProvider : text.linkProvider, { provider: name })}
          disabled={busy}
          onClick={() => (account ? unlink.mutate(account.accountId) : link.mutate())}
          size="sm"
          variant={account ? "ghost" : "outline"}
        >
          {busy && <Spinner data-icon="inline-start" />}
          {account ? text.unlink : text.link}
        </Button>
      </div>
      {fresh.prompt}
    </li>
  );
}

/** Connects and disconnects the `socialProviders`; better-auth keeps the last way to sign in. */
export function LinkedAccountsCard() {
  const { socialProviders } = useAuth();
  const { accountsCard: text } = useLocalization();
  const accounts = useAccounts();
  if (socialProviders.length === 0) return null;
  return (
    <SettingsCard description={text.description} title={text.title}>
      {accounts.isPending ? (
        <Skeleton className="h-24" />
      ) : (
        <ul aria-label={text.title} className="divide-y">
          {socialProviders.map((provider) => (
            <ProviderRow
              account={accounts.data?.find((account) => account.providerId === provider)}
              key={provider}
              provider={provider}
            />
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}
