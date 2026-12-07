import { useNavigate } from "@tanstack/react-router";
import type * as React from "react";
import { cn } from "cn";
import { VenetianMaskIcon } from "lucide-react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { DropdownMenuItem } from "@/registry/ui-sdk/components/ui/dropdown-menu";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/registry/ui-sdk/components/ui/tabs";

import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";

import type {
  AdminClient,
  AdminSession,
  AdminUser,
} from "@/registry/ui-sdk/components/auth/admin/admin-client";
import {
  AdminUsersCard,
  type AdminOptions,
  useAdminText,
} from "@/registry/ui-sdk/components/auth/admin/admin-users";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useAuthPaths, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const ADMIN_TAB = "admin";

/** The signed-in admin is impersonating someone: the session the admin plugin made for it. */
export function useImpersonation() {
  const session = useSession();
  const impersonatedBy = (session.data?.session as AdminSession | undefined)?.impersonatedBy;
  return impersonatedBy ? session.data!.user : null;
}

function useStopImpersonating(client: AdminClient, options: AdminOptions) {
  const paths = useAuthPaths();
  const navigate = useNavigate();
  return useAuthMutation(() => client.admin.stopImpersonating(), {
    onSuccess: () =>
      navigate({ href: options.stopImpersonatingRedirect ?? paths.settingsTab(ADMIN_TAB) }),
  });
}

function StopImpersonatingItem({
  client,
  options,
}: {
  client: AdminClient;
  options: AdminOptions;
}) {
  const text = useAdminText();
  const user = useImpersonation();
  const stop = useStopImpersonating(client, options);
  if (!user) return null;
  return (
    <DropdownMenuItem disabled={stop.isPending} onClick={() => stop.mutate()}>
      {stop.isPending ? <Spinner /> : <VenetianMaskIcon aria-hidden="true" />}
      {text.stopImpersonating}
    </DropdownMenuItem>
  );
}

/**
 * A bar across the page while an admin is signed in as someone else, with a button to stop.
 * Put it at the top of your layout; it renders nothing otherwise.
 */
export function ImpersonationBanner({
  client,
  options = {},
  className,
}: {
  client: AdminClient;
  options?: AdminOptions;
  className?: string;
}) {
  const text = useAdminText();
  const user = useImpersonation();
  const stop = useStopImpersonating(client, options);
  if (!user) return null;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-primary px-4 py-2 text-sm text-primary-foreground",
        className,
      )}
      role="status"
    >
      <span className="flex items-center gap-2">
        <VenetianMaskIcon aria-hidden="true" className="size-4" />
        {format(text.impersonating, { name: user.name || user.email })}
      </span>
      <Button
        aria-busy={stop.isPending || undefined}
        disabled={stop.isPending}
        onClick={() => stop.mutate()}
        size="sm"
        variant="secondary"
      >
        {stop.isPending && <Spinner data-icon="inline-start" />}
        {text.stopImpersonating}
      </Button>
    </div>
  );
}

function TabLabel() {
  return useAdminText().tab;
}

const USERS = "users";

/** Users, and the pages other plugins add, like every organization, as sub-tabs. */
function AdminTab({ users }: { users: React.ReactNode }) {
  const { plugins } = useAuth();
  const text = useAdminText();
  const paths = useAuthPaths();
  const sections = plugins.flatMap((plugin) => plugin.adminSections ?? []);
  const wanted = useSearchParam("section") ?? USERS;
  if (sections.length === 0) return users;
  const current = sections.some(({ id }) => id === wanted) ? wanted : USERS;
  const href = (id: string) =>
    id === USERS ? paths.settingsTab(ADMIN_TAB) : `${paths.settingsTab(ADMIN_TAB)}?section=${id}`;
  return (
    <Tabs value={current}>
      <TabsList aria-label={text.tab} variant="line">
        <TabsTrigger render={<RouterLink href={href(USERS)} />} value={USERS}>
          {text.title}
        </TabsTrigger>
        {sections.map(({ id, label }) => (
          <TabsTrigger key={id} render={<RouterLink href={href(id)} />} value={id}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      <TabsContent className="mt-4" value={USERS}>
        {users}
      </TabsContent>
      {sections.map(({ id, component: Section }) => (
        <TabsContent className="mt-4" key={id} value={id}>
          <Section />
        </TabsContent>
      ))}
    </Tabs>
  );
}

export type AdminPluginOptions = AdminOptions & {
  /** The server's `adminUserIds`: admins whatever their role. */
  adminUserIds?: string[];
};

/**
 * Users, for better-auth's admin plugin: an Admin settings tab, only for users whose role can
 * list users, with every user in a searchable, paged table, to create, change roles, set
 * passwords, sign out, ban, impersonate and delete them; and while impersonating, a Stop
 * impersonating item in the user menu. Pass the client created with `adminClient()`, with
 * the same `ac` and `roles` as the server if you have custom ones. Put `<ImpersonationBanner>`
 * in your layout too.
 */
export function adminPlugin(client: AdminClient, options: AdminPluginOptions = {}) {
  const { adminUserIds = [], ...card } = options;
  const isAdmin = (user: User) =>
    adminUserIds.includes(user.id) ||
    ((user as AdminUser).role ?? "user").split(",").some((role) => {
      try {
        return client.admin.checkRolePermission({
          role: role.trim() as "admin",
          permissions: { user: ["list"] },
        });
      } catch {
        // A role the client wasn't told about.
        return false;
      }
    });
  return defineAuthPlugin({
    id: "admin",
    settingsTabs: [{ id: ADMIN_TAB, label: <TabLabel />, when: isAdmin }],
    settings: [
      {
        tab: ADMIN_TAB,
        component: () => <AdminTab users={<AdminUsersCard client={client} options={card} />} />,
      },
    ],
    userMenuNotices: [() => <StopImpersonatingItem client={client} options={card} />],
  });
}
