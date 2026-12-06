import { queryOptions, useQuery } from "@tanstack/react-query";
import { useRouterState } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import { UserPlusIcon, UsersIcon } from "lucide-react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button, buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import {
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/registry/ui-sdk/components/ui/dropdown-menu";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import type { MultiSessionClient } from "@/registry/ui-sdk/components/auth/multi-session/multi-session-client";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import type { AuthSession } from "@/registry/ui-sdk/lib/auth/auth-client";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { authKeys, useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const multiSessionText = {
  switch: "Switch account",
  add: "Add an account",
  switched: "Switched to {name}.",
  title: "Accounts on this device",
  description: "Accounts signed in on this browser. Switch between them without signing out.",
  current: "Current",
  use: "Switch",
  useAccount: "Switch to {name}",
  signOut: "Sign out",
  signOutAccount: "Sign out {name}",
  signedOut: "Signed out {name}.",
};

const deviceSessionsKey = () => [...authKeys.all, "device-sessions"] as const;

export const deviceSessionsQueryOptions = (client: MultiSessionClient) =>
  queryOptions({
    queryKey: deviceSessionsKey(),
    queryFn: () => unwrap(client.multiSession.listDeviceSessions()),
  });

function useAddAccountHref() {
  const paths = useAuthPaths();
  const here = useRouterState({ select: (state) => state.location.href });
  return `${paths.signIn}?${new URLSearchParams({ redirect: here })}`;
}

function useSwitch(client: MultiSessionClient) {
  const text = useLocalization("multiSession", multiSessionText);
  // Every auth query belongs to the account that was active; refetch them all.
  return useAuthMutation(
    (_client, account: AuthSession) =>
      client.multiSession.setActive({ sessionToken: account.session.token }),
    {
      onSuccess: (_data, account) => {
        toast.success(format(text.switched, { name: account.user.name || account.user.email }));
      },
    },
  );
}

/** The Switch account submenu of the UserButton: every account on this device, and Add. */
function AccountSwitcher({ client }: { client: MultiSessionClient }) {
  const text = useLocalization("multiSession", multiSessionText);
  const current = useSession().data?.session.token;
  const accounts = useQuery(deviceSessionsQueryOptions(client));
  const switchTo = useSwitch(client);
  const addHref = useAddAccountHref();
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <UsersIcon aria-hidden="true" />
        {text.switch}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-56">
        {accounts.data && accounts.data.length > 0 && (
          <>
            <DropdownMenuRadioGroup
              onValueChange={(token) => {
                const account = accounts.data.find(({ session }) => session.token === token);
                if (account && token !== current) return switchTo.mutateAsync(account);
                return undefined;
              }}
              value={current ?? null}
            >
              {accounts.data.map((account) => (
                <DropdownMenuRadioItem key={account.session.token} value={account.session.token}>
                  <UserAvatar size="sm" user={account.user} />
                  <span className="grid min-w-0 leading-tight">
                    <span className="truncate">{account.user.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {account.user.email}
                    </span>
                  </span>
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem render={<RouterLink href={addHref} />}>
          <UserPlusIcon aria-hidden="true" />
          {text.add}
        </DropdownMenuItem>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

function AccountRow({ client, account }: { client: MultiSessionClient; account: AuthSession }) {
  const text = useLocalization("multiSession", multiSessionText);
  const current = useSession().data?.session.token === account.session.token;
  const name = account.user.name || account.user.email;
  const switchTo = useSwitch(client);
  const revoke = useAuthMutation(
    () => client.multiSession.revoke({ sessionToken: account.session.token }),
    { invalidates: [deviceSessionsKey()], successMessage: format(text.signedOut, { name }) },
  );
  const busy = switchTo.isPending || revoke.isPending;
  return (
    <li className="flex items-center gap-3 py-3">
      <UserAvatar user={account.user} />
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate font-medium">{account.user.name}</span>
        <span className="truncate text-xs text-muted-foreground">{account.user.email}</span>
      </span>
      {current ? (
        <Badge variant="secondary">{text.current}</Badge>
      ) : (
        <>
          <Button
            aria-busy={switchTo.isPending || undefined}
            aria-label={format(text.useAccount, { name })}
            disabled={busy}
            onClick={() => switchTo.mutate(account)}
            size="sm"
            variant="outline"
          >
            {switchTo.isPending && <Spinner data-icon="inline-start" />}
            {text.use}
          </Button>
          <Button
            aria-busy={revoke.isPending || undefined}
            aria-label={format(text.signOutAccount, { name })}
            disabled={busy}
            onClick={() => revoke.mutate()}
            size="sm"
            variant="ghost"
          >
            {revoke.isPending && <Spinner data-icon="inline-start" />}
            {text.signOut}
          </Button>
        </>
      )}
    </li>
  );
}

/** The accounts signed in on this device, to switch to or sign out one at a time. */
export function DeviceAccountsCard({ client }: { client: MultiSessionClient }) {
  const text = useLocalization("multiSession", multiSessionText);
  const accounts = useQuery(deviceSessionsQueryOptions(client));
  const addHref = useAddAccountHref();
  return (
    <SettingsCard
      action={
        <RouterLink className={buttonVariants({ variant: "outline" })} href={addHref}>
          <UserPlusIcon aria-hidden="true" data-icon="inline-start" />
          {text.add}
        </RouterLink>
      }
      description={text.description}
      title={text.title}
    >
      {accounts.isPending ? (
        <Skeleton className="h-16" />
      ) : (
        <ul aria-label={text.title} className="divide-y">
          {accounts.data?.map((account) => (
            <AccountRow account={account} client={client} key={account.session.token} />
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}

/**
 * Several accounts on one device, for better-auth's multi-session plugin: a Switch account
 * submenu in the UserButton, with Add an account, and an Accounts on this device card on the
 * security tab to switch or sign out one. Pass the client created with `multiSessionClient()`.
 */
export function multiSessionPlugin(client: MultiSessionClient) {
  return defineAuthPlugin({
    id: "multi-session",
    userMenuItems: [() => <AccountSwitcher client={client} />],
    settings: [{ tab: "security", component: () => <DeviceAccountsCard client={client} /> }],
  });
}
