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
import { LinkedAccountsCard } from "@/registry/ui-sdk/components/auth/settings/linked-accounts-card";
import { ProfileCard } from "@/registry/ui-sdk/components/auth/settings/profile-card";
import { SessionsCard } from "@/registry/ui-sdk/components/auth/settings/sessions-card";
import { UpdateNameCard } from "@/registry/ui-sdk/components/auth/settings/update-name-card";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { settingsTabs, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import type { SettingsTab } from "@/registry/ui-sdk/lib/auth/plugin";
import { useSession } from "@/registry/ui-sdk/lib/auth/queries";

const isSettingsTab = (tab: string): tab is SettingsTab =>
  (settingsTabs as readonly string[]).includes(tab);

function BuiltInCards({ tab, user }: { tab: SettingsTab; user: User }) {
  if (tab === "account") {
    return (
      <>
        <ChangeAvatarCard user={user} />
        <UpdateNameCard user={user} />
        <ChangeEmailCard user={user} />
        <ProfileCard user={user} />
        <AppearanceCard />
      </>
    );
  }
  return (
    <>
      <ChangePasswordCard user={user} />
      <SessionsCard />
      <LinkedAccountsCard />
    </>
  );
}

/**
 * The account settings, one tab per route: `createFileRoute("/settings/$tab")` with
 * `<SettingsView tab={params.tab} />`. Signed-out visitors go to sign in and come back here.
 * Plugins add cards to a tab after the built-in ones.
 */
export function SettingsView({ tab, className }: { tab: string; className?: string }) {
  const { plugins } = useAuth();
  const { settings: text } = useLocalization();
  const paths = useAuthPaths();
  const session = useSession();

  if (!isSettingsTab(tab)) throw notFound();
  if (session.isPending) {
    return <Skeleton className={cn("h-96 w-full max-w-2xl", className)} />;
  }
  const user = session.data?.user;
  if (!user) {
    // From the tab, not the live location: that may already be the next page.
    const redirect = paths.settingsTab(tab);
    return <RouterRedirect href={`${paths.signIn}?${new URLSearchParams({ redirect })}`} />;
  }

  const pluginCards: React.ReactNode[] = plugins.flatMap((plugin) =>
    (plugin.settings ?? [])
      .filter((card) => card.tab === tab)
      .map(({ component: Card }, index) => <Card key={`${plugin.id}:${index}`} />),
  );

  return (
    <div className={cn("flex w-full max-w-2xl flex-col gap-6", className)}>
      <h1 className="text-2xl font-semibold">{text.title}</h1>
      <Tabs value={tab}>
        <TabsList>
          {settingsTabs.map((value) => (
            <TabsTrigger
              key={value}
              render={<RouterLink href={paths.settingsTab(value)} />}
              value={value}
            >
              {text[value]}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent className="mt-4 flex flex-col gap-6" value={tab}>
          <BuiltInCards tab={tab} user={user} />
          {pluginCards}
          {/* Last, after any plugin's cards: it ends the account. */}
          {tab === "account" && <DeleteAccountCard user={user} />}
        </TabsContent>
      </Tabs>
    </div>
  );
}
