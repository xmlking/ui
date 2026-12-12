import { notFound } from "@tanstack/react-router";
import { cn } from "cn";
import type * as React from "react";

import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/ui-sdk/components/ui/tabs";

import { RouterLink, RouterRedirect } from "@/registry/ui-sdk/components/auth/auth-card";
import { AppearanceCard } from "@/registry/ui-sdk/components/auth/settings/appearance-card";
import { ChangeAvatarCard } from "@/registry/ui-sdk/components/auth/settings/change-avatar-card";
import { ChangeEmailCard } from "@/registry/ui-sdk/components/auth/settings/change-email-card";
import { ChangePasswordCard } from "@/registry/ui-sdk/components/auth/settings/change-password-card";
import { DeleteAccountCard } from "@/registry/ui-sdk/components/auth/settings/delete-account-card";
import { ReauthenticationAlert } from "@/registry/ui-sdk/components/auth/settings/fresh-session";
import { LinkedAccountsCard } from "@/registry/ui-sdk/components/auth/settings/linked-accounts-card";
import { ProfileCard } from "@/registry/ui-sdk/components/auth/settings/profile-card";
import { SessionsCard } from "@/registry/ui-sdk/components/auth/settings/sessions-card";
import { UpdateNameCard } from "@/registry/ui-sdk/components/auth/settings/update-name-card";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { settingsTabs, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import type {
  AuthPlugin,
  BuiltInSettingsCard,
  BuiltInSettingsTab,
} from "@/registry/ui-sdk/lib/auth/plugin";
import { useSession } from "@/registry/ui-sdk/lib/auth/queries";

const isBuiltInTab = (tab: string): tab is BuiltInSettingsTab =>
  (settingsTabs as readonly string[]).includes(tab);

const builtInCards: Record<
  BuiltInSettingsTab,
  { id: BuiltInSettingsCard; Card: React.ComponentType<{ user: User }> }[]
> = {
  account: [
    { id: "avatar", Card: ChangeAvatarCard },
    { id: "name", Card: UpdateNameCard },
    { id: "email", Card: ChangeEmailCard },
    { id: "profile", Card: ProfileCard },
    { id: "appearance", Card: AppearanceCard },
  ],
  security: [
    { id: "password", Card: ChangePasswordCard },
    { id: "sessions", Card: SessionsCard },
    { id: "accounts", Card: LinkedAccountsCard },
  ],
};

/**
 * The account settings, one tab per route: `createFileRoute("/settings/$tab")` with
 * `<SettingsView tab={params.tab} />`. Signed-out visitors go to sign in and come back here.
 * Plugins add cards to a tab after the built-in ones, and tabs of their own.
 */
export function SettingsView({ tab, className }: { tab: string; className?: string }) {
  const { plugins } = useAuth();
  const { settings: text } = useLocalization();
  const paths = useAuthPaths();
  const session = useSession();

  const allTabs = [
    ...settingsTabs.map((id): NonNullable<AuthPlugin["settingsTabs"]>[number] => ({
      id,
      label: text[id],
    })),
    ...plugins.flatMap((plugin) => plugin.settingsTabs ?? []),
  ];
  if (!allTabs.some(({ id }) => id === tab)) throw notFound();
  if (session.isPending) {
    return <Skeleton className={cn("h-96 w-full max-w-2xl", className)} />;
  }
  const user = session.data?.user;
  if (!user) {
    // From the tab, not the live location: that may already be the next page.
    const redirect = paths.settingsTab(tab);
    return <RouterRedirect href={`${paths.signIn}?${new URLSearchParams({ redirect })}`} />;
  }
  const tabs = allTabs.filter(({ when }) => when?.(user) ?? true);
  if (!tabs.some(({ id }) => id === tab)) throw notFound();

  const entries = plugins.flatMap((plugin) =>
    (plugin.settings ?? [])
      .filter((card) => card.tab === tab)
      .map((card, index) => ({ ...card, key: `${plugin.id}:${index}` })),
  );
  // A plugin's card takes the place of the built-in card it replaces; the rest go after.
  const cards: React.ReactNode[] = [
    ...(isBuiltInTab(tab) ? builtInCards[tab] : []).map(({ id, Card }) => {
      const replacement = entries.find((entry) => entry.replaces === id);
      return replacement ? (
        <replacement.component key={replacement.key} />
      ) : (
        <Card key={id} user={user} />
      );
    }),
    ...entries
      .filter((entry) => !entry.replaces)
      .map(({ component: Card, key }) => <Card key={key} />),
  ];

  return (
    <div className={cn("flex w-full max-w-2xl flex-col gap-6", className)}>
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <ReauthenticationAlert user={user} />
      <Tabs value={tab}>
        <TabsList>
          {tabs.map(({ id, label }) => (
            <TabsTrigger key={id} render={<RouterLink href={paths.settingsTab(id)} />} value={id}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent className="mt-4 flex flex-col gap-6" value={tab}>
          {cards}
          {/* Last, after any plugin's cards: it ends the account. */}
          {tab === "account" && <DeleteAccountCard user={user} />}
        </TabsContent>
      </Tabs>
    </div>
  );
}
