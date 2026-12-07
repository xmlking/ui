import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import { Building2Icon, MailIcon, PlusIcon, SettingsIcon, UserIcon } from "lucide-react";
import type * as React from "react";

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

import { AuthCard, RouterLink, RouterRedirect } from "@/registry/ui-sdk/components/auth/auth-card";
import type {
  OrganizationClient,
  OrganizationRolesClient,
  OrganizationTeamsClient,
  Permissions,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import {
  organizationKeys,
  useActiveOrganizationId,
  useOrganizations,
  useReceivedInvitations,
} from "@/registry/ui-sdk/components/auth/organization/organization-queries";
import {
  RolesCard,
  useRoleNames,
} from "@/registry/ui-sdk/components/auth/organization/organization-roles";
import {
  OrganizationLogo,
  useOrganizationText,
  useRoleName,
} from "@/registry/ui-sdk/components/auth/organization/organization-shared";
import { OrganizationSettings } from "@/registry/ui-sdk/components/auth/organization/organization-tab";
import {
  type TeamOptions,
  TeamsCard,
  TeamSwitcher,
} from "@/registry/ui-sdk/components/auth/organization/organization-teams";
import {
  ORGANIZATION_TAB,
  ORGANIZATIONS_TAB,
  OrganizationsCard,
  ReceivedInvitationsCard,
} from "@/registry/ui-sdk/components/auth/organization/organizations-tab";
import { AvatarCount } from "@/registry/ui-sdk/components/auth/user-button";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

const ACCEPT_VIEW = "accept-invitation";

/** The number of pending invitations, on the UserButton's avatar. */
function InvitationsCount({ client }: { client: OrganizationClient }) {
  const text = useOrganizationText();
  const count = useReceivedInvitations(client).data?.length ?? 0;
  return (
    <AvatarCount
      count={count}
      label={count === 1 ? text.invitationsOne : format(text.invitationsMany, { count })}
    />
  );
}

/** "2 invitations" in the UserButton menu, to the Organizations tab; nothing without any. */
function InvitationsMenuItem({ client }: { client: OrganizationClient }) {
  const text = useOrganizationText();
  const paths = useAuthPaths();
  const count = useReceivedInvitations(client).data?.length ?? 0;
  if (count === 0) return null;
  return (
    <DropdownMenuItem render={<RouterLink href={paths.settingsTab(ORGANIZATIONS_TAB)} />}>
      <MailIcon aria-hidden="true" />
      {count === 1 ? text.invitationsOne : format(text.invitationsMany, { count })}
    </DropdownMenuItem>
  );
}

/** The Organization submenu of the UserButton: switch, or go to its settings or create one. */
function OrganizationSwitcher({
  client,
  canCreate,
}: {
  client: OrganizationClient;
  canCreate: boolean;
}) {
  const text = useOrganizationText();
  const paths = useAuthPaths();
  const activeId = useActiveOrganizationId();
  const organizations = useOrganizations(client);
  const active = organizations.data?.find((organization) => organization.id === activeId);
  const use = useAuthMutation(
    (_client, id: string | null) => client.organization.setActive({ organizationId: id }),
    {
      onSuccess: (_data, id) => {
        const name = organizations.data?.find((organization) => organization.id === id)?.name;
        toast.success(name ? format(text.switched, { name }) : text.switchedPersonal);
      },
    },
  );
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        {active ? (
          <OrganizationLogo className="size-4" organization={active} size="sm" />
        ) : (
          <Building2Icon aria-hidden="true" />
        )}
        <span className="grid leading-tight">
          {text.switch}
          <span className="truncate text-xs text-muted-foreground">
            {active?.name ?? text.personal}
          </span>
        </span>
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-56">
        <DropdownMenuRadioGroup
          onValueChange={(value) =>
            value === (activeId ?? "") ? undefined : use.mutateAsync(value || null)
          }
          value={activeId ?? ""}
        >
          <DropdownMenuRadioItem value="">
            <UserIcon aria-hidden="true" />
            {text.personal}
          </DropdownMenuRadioItem>
          {organizations.data?.map((organization) => (
            <DropdownMenuRadioItem key={organization.id} value={organization.id}>
              <OrganizationLogo className="size-5" organization={organization} size="sm" />
              {organization.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        {active && (
          <DropdownMenuItem render={<RouterLink href={paths.settingsTab(ORGANIZATION_TAB)} />}>
            <SettingsIcon aria-hidden="true" />
            {text.settings}
          </DropdownMenuItem>
        )}
        {canCreate && (
          <DropdownMenuItem
            render={<RouterLink href={`${paths.settingsTab(ORGANIZATIONS_TAB)}?create`} />}
          >
            <PlusIcon aria-hidden="true" />
            {text.create}
          </DropdownMenuItem>
        )}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

/**
 * Answers an emailed invitation, from its `?id=`: who's inviting, to what, as which role.
 * Signed-out visitors sign in first and come back. Point better-auth's
 * `sendInvitationEmail` link here: `/auth/accept-invitation?id=${invitation.id}`.
 */
function AcceptInvitation({
  client,
  className,
}: {
  client: OrganizationClient;
  className?: string;
}) {
  const text = useOrganizationText();
  const roleName = useRoleName();
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const session = useSession();
  const id = useSearchParam("id") ?? "";
  const invitation = useQuery({
    queryKey: organizationKeys.invitation(id),
    queryFn: () => unwrap(client.organization.getInvitation({ query: { id } })),
    enabled: Boolean(id && session.data),
    retry: false,
  });
  const answer = useAuthMutation(
    async (_client, accept: boolean) => {
      if (!accept) return client.organization.rejectInvitation({ invitationId: id });
      const accepted = await client.organization.acceptInvitation({ invitationId: id });
      if (accepted.error || !invitation.data) return accepted;
      return client.organization.setActive({ organizationId: invitation.data.organizationId });
    },
    {
      onSuccess: async (_data, accept) => {
        if (accept && invitation.data) {
          toast.success(format(text.joined, { name: invitation.data.organizationName }));
          await navigate({ href: paths.settingsTab(ORGANIZATION_TAB) });
        } else {
          toast.success(text.declined);
          await navigate({ href: paths.settingsTab(ORGANIZATIONS_TAB) });
        }
      },
    },
  );

  if (session.isPending) return <Skeleton className="h-48 w-full max-w-sm" />;
  if (!session.data) {
    const here = `${paths.view(ACCEPT_VIEW)}?${new URLSearchParams({ id })}`;
    return <RouterRedirect href={`${paths.signIn}?${new URLSearchParams({ redirect: here })}`} />;
  }
  if (invitation.isPending && id) return <Skeleton className="h-48 w-full max-w-sm" />;
  if (!invitation.data || invitation.data.status !== "pending") {
    return (
      <AuthCard
        className={className}
        description={text.invitationGoneDescription}
        title={text.invitationGone}
      >
        <RouterLink className={buttonVariants()} href={paths.settingsTab(ORGANIZATIONS_TAB)}>
          {text.goToOrganizations}
        </RouterLink>
      </AuthCard>
    );
  }
  const { organizationName: name, inviterEmail, role } = invitation.data;
  return (
    <AuthCard
      className={className}
      description={format(text.invitationDescription, {
        inviter: inviterEmail,
        role: roleName(role),
      })}
      title={format(text.invitationTitle, { name })}
    >
      <div className="flex flex-col items-center gap-2 py-2">
        <OrganizationLogo className="size-14" organization={{ name, logo: null }} size="lg" />
        <span className="font-medium">{name}</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={answer.isPending} onClick={() => answer.mutate(false)} variant="outline">
          {text.decline}
        </Button>
        <Button
          aria-busy={answer.isPending || undefined}
          disabled={answer.isPending}
          onClick={() => answer.mutate(true)}
        >
          {answer.isPending && <Spinner data-icon="inline-start" />}
          {text.accept}
        </Button>
      </div>
    </AuthCard>
  );
}

function TabLabel({ name }: { name: "organizationsTab" | "organizationTab" }) {
  return useOrganizationText()[name];
}

export type OrganizationOptions = {
  /**
   * Teams, for the server's `teams: { enabled: true }`: a Teams card and a Team switcher. Pass
   * the server's `maximumMembersPerTeam` and `allowRemovingAllTeams` too, to follow them.
   */
  teams?: boolean | TeamOptions;
  /** Custom roles, for the server's `dynamicAccessControl: { enabled: true }`: a Roles card. */
  roles?: boolean;
  /** Your access control's statements, when they aren't better-auth's defaults. */
  statements?: Permissions;
  /**
   * Who may create organizations, like the server's `allowUserToCreateOrganization`; the rest
   * don't see Create organization. Everyone, by default.
   */
  canCreate?: (user: User) => boolean;
};

type ClientFor<O extends OrganizationOptions> = OrganizationClient &
  (O["teams"] extends true | TeamOptions ? OrganizationTeamsClient : unknown) &
  (O["roles"] extends true ? OrganizationRolesClient : unknown);

/**
 * Organizations, for better-auth's organization plugin: a switcher in the user menu, an
 * Organizations settings tab to create, switch to and join them, an Organization tab for the
 * active one (profile, members, invitations, leaving and deleting), and an accept-invitation
 * view. With `teams` and `roles`, teams and custom roles too; the client needs the matching
 * `organizationClient()` options, which the types check.
 */
export function organizationPlugin<const O extends OrganizationOptions = object>(
  client: ClientFor<O>,
  options: O = {} as O,
) {
  // `ClientFor<O>` already required these clients for these options.
  const teams = options.teams ? (client as unknown as OrganizationTeamsClient) : undefined;
  const roles = options.roles ? (client as unknown as OrganizationRolesClient) : undefined;

  function useCanCreate() {
    const user = useSession().data?.user;
    return Boolean(user) && (options.canCreate?.(user!) ?? true);
  }

  function OrganizationTab() {
    const roleNames = useRoleNames(roles);
    const canCreate = useCanCreate();
    const { plugins } = useAuth();
    const cards = plugins.flatMap((plugin) =>
      (plugin.organizationCards ?? []).map((Card, index) => ({
        Card,
        key: `${plugin.id}:${index}`,
      })),
    );
    return (
      <OrganizationSettings
        canCreate={canCreate}
        client={client}
        teamsClient={teams}
        extra={(organization): React.ReactNode => (
          <>
            {teams && (
              <TeamsCard
                client={teams}
                options={typeof options.teams === "object" ? options.teams : {}}
                organization={organization}
              />
            )}
            {roles && (
              <RolesCard
                client={roles}
                organization={organization}
                statements={options.statements}
              />
            )}
            {cards.map(({ Card, key }) => (
              <Card key={key} organizationId={organization.id} />
            ))}
          </>
        )}
        roles={roleNames}
      />
    );
  }

  return defineAuthPlugin({
    id: "organization",
    settingsTabs: [
      { id: ORGANIZATION_TAB, label: <TabLabel name="organizationTab" /> },
      { id: ORGANIZATIONS_TAB, label: <TabLabel name="organizationsTab" /> },
    ],
    settings: [
      { tab: ORGANIZATION_TAB, component: OrganizationTab },
      { tab: ORGANIZATIONS_TAB, component: () => <ReceivedInvitationsCard client={client} /> },
      {
        tab: ORGANIZATIONS_TAB,
        component: function Organizations() {
          return <OrganizationsCard canCreate={useCanCreate()} client={client} />;
        },
      },
    ],
    userButtonBadges: [() => <InvitationsCount client={client} />],
    userMenuNotices: [() => <InvitationsMenuItem client={client} />],
    userMenuItems: [
      function Switcher() {
        return <OrganizationSwitcher canCreate={useCanCreate()} client={client} />;
      },
      ...(teams ? [() => <TeamSwitcher client={teams} />] : []),
    ],
    views: {
      [ACCEPT_VIEW]: ({ className }) => <AcceptInvitation className={className} client={client} />,
    },
  });
}
