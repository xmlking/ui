import { useQuery } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import { ChevronDownIcon, UsersRoundIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Checkbox } from "@/registry/ui-sdk/components/ui/checkbox";
import {
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
} from "@/registry/ui-sdk/components/ui/dropdown-menu";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type {
  FullOrganization,
  OrganizationTeamsClient,
  Team,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import {
  organizationKeys,
  useActiveOrganizationId,
  useCan,
} from "@/registry/ui-sdk/components/auth/organization/organization-queries";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const teamsText = {
  title: "Teams",
  description: "Groups within the organization, each with its own members.",
  empty: "No teams yet.",
  newTeam: "New team",
  newTeamPlaceholder: "Design",
  nameRequired: "Name the team.",
  create: "Create team",
  created: "Created {name}.",
  members: "Members of {name}",
  memberCount: "{count} members",
  showMembers: "Show the members of {name}",
  inTeam: "{name} is in {team}",
  delete: "Delete",
  deleteTeam: "Delete {name}",
  deleted: "Deleted {name}.",
  switch: "Team",
  noTeam: "No team",
  switched: "Switched to {name}.",
};

const useTeamsText = () => useLocalization("teams", teamsText);

function TeamMembers({
  client,
  team,
  organization,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
}) {
  const text = useTeamsText();
  const { localization } = useAuth();
  const can = useCan(client);
  const editable = can({ team: ["update"] });
  const key = [...organizationKeys.teams(organization.id), team.id, "members"];
  const members = useQuery({
    queryKey: key,
    queryFn: () => unwrap(client.organization.listTeamMembers({ query: { teamId: team.id } })),
  });
  const toggle = useAuthMutation(
    (_client, { userId, on }: { userId: string; on: boolean }) =>
      on
        ? client.organization.addTeamMember({ teamId: team.id, userId })
        : client.organization.removeTeamMember({ teamId: team.id, userId }),
    {
      invalidates: [organizationKeys.teams(organization.id)],
      toastErrors: false,
      onError: (error) => toast.error(errorMessage(error, localization)),
    },
  );
  if (members.isPending) return <Skeleton className="h-16" />;
  const inTeam = new Set(members.data?.map((member) => member.userId));
  return (
    <ul aria-label={format(text.members, { name: team.name })} className="grid gap-2 ps-8 pt-2">
      {organization.members.map((member) => (
        <li className="flex items-center gap-3" key={member.id}>
          <Checkbox
            aria-label={format(text.inTeam, { name: member.user.name, team: team.name })}
            checked={inTeam.has(member.userId)}
            disabled={!editable || toggle.isPending}
            onCheckedChange={(checked) =>
              toggle.mutate({ userId: member.userId, on: checked === true })
            }
          />
          <UserAvatar size="sm" user={member.user} />
          <span className="truncate text-sm">{member.user.name}</span>
        </li>
      ))}
    </ul>
  );
}

function TeamRow({
  client,
  team,
  organization,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
}) {
  const text = useTeamsText();
  const can = useCan(client);
  const [open, setOpen] = React.useState(false);
  const remove = useAuthMutation(
    () => client.organization.removeTeam({ teamId: team.id, organizationId: organization.id }),
    { successMessage: format(text.deleted, { name: team.name }) },
  );
  return (
    <li className="py-3">
      <div className="flex items-center gap-3">
        <Button
          aria-expanded={open}
          aria-label={format(text.showMembers, { name: team.name })}
          onClick={() => setOpen(!open)}
          size="icon-sm"
          variant="ghost"
        >
          <ChevronDownIcon
            aria-hidden="true"
            className={open ? "rotate-180 transition-transform" : "transition-transform"}
          />
        </Button>
        <UsersRoundIcon aria-hidden="true" className="size-4 text-muted-foreground" />
        <span className="flex-1 font-medium">{team.name}</span>
        {can({ team: ["delete"] }) && (
          <Button
            aria-busy={remove.isPending || undefined}
            aria-label={format(text.deleteTeam, { name: team.name })}
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
            size="sm"
            variant="ghost"
          >
            {remove.isPending && <Spinner data-icon="inline-start" />}
            {text.delete}
          </Button>
        )}
      </div>
      {open && <TeamMembers client={client} organization={organization} team={team} />}
    </li>
  );
}

/** The organization's teams: create and delete them, and choose who's in each. */
export function TeamsCard({
  client,
  organization,
}: {
  client: OrganizationTeamsClient;
  organization: FullOrganization;
}) {
  const text = useTeamsText();
  const can = useCan(client);
  const submitError = useSubmitError({ TEAM_ALREADY_EXISTS: "teamName" });
  const teams = useQuery({
    queryKey: organizationKeys.teams(organization.id),
    queryFn: () =>
      unwrap(client.organization.listTeams({ query: { organizationId: organization.id } })),
  });
  const create = useAuthMutation(
    (_client, name: string) =>
      client.organization.createTeam({ name, organizationId: organization.id }),
    {
      toastErrors: false,
      onSuccess: (_data, name) => toast.success(format(text.created, { name })),
    },
  );
  const form = useAuthForm({
    defaultValues: { teamName: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ teamName: value.teamName.trim() ? undefined : text.nameRequired }),
      onSubmitAsync: async ({ value }) => {
        try {
          await create.mutateAsync(value.teamName.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ formApi }) => formApi.reset(),
  });
  const canCreate = can({ team: ["create"] });
  return (
    <form.AppForm>
      <SettingsCard
        action={canCreate && <form.SubmitButton>{text.create}</form.SubmitButton>}
        description={text.description}
        title={text.title}
      >
        <div className="flex flex-col gap-4">
          {teams.isPending ? (
            <Skeleton className="h-16" />
          ) : teams.data?.length ? (
            <ul aria-label={text.title} className="divide-y">
              {teams.data.map((team) => (
                <TeamRow client={client} key={team.id} organization={organization} team={team} />
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">{text.empty}</p>
          )}
          {canCreate && (
            <form.FormWrapper>
              <form.AppField name="teamName">
                {(field) => (
                  <field.TextField
                    autoComplete="off"
                    label={text.newTeam}
                    placeholder={text.newTeamPlaceholder}
                  />
                )}
              </form.AppField>
              <form.FormError />
            </form.FormWrapper>
          )}
        </div>
      </SettingsCard>
    </form.AppForm>
  );
}

/** The Team submenu of the UserButton: the user's teams in the active organization. */
export function TeamSwitcher({ client }: { client: OrganizationTeamsClient }) {
  const text = useTeamsText();
  const organizationId = useActiveOrganizationId();
  const session = useSession().data?.session as { activeTeamId?: string | null } | undefined;
  const teams = useQuery({
    queryKey: [...organizationKeys.teams(organizationId), "mine"],
    queryFn: () => unwrap(client.organization.listUserTeams()),
    enabled: Boolean(organizationId),
  });
  const mine = teams.data?.filter((team) => team.organizationId === organizationId) ?? [];
  const use = useAuthMutation(
    (_client, team: Team | null) => client.organization.setActiveTeam({ teamId: team?.id ?? null }),
    {
      onSuccess: (_data, team) => {
        if (team) toast.success(format(text.switched, { name: team.name }));
      },
    },
  );
  if (!organizationId || mine.length === 0) return null;
  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <UsersRoundIcon aria-hidden="true" />
        {text.switch}
      </DropdownMenuSubTrigger>
      <DropdownMenuSubContent className="min-w-48">
        <DropdownMenuRadioGroup
          onValueChange={(id) => use.mutateAsync(mine.find((team) => team.id === id) ?? null)}
          value={session?.activeTeamId ?? ""}
        >
          <DropdownMenuRadioItem value="">{text.noTeam}</DropdownMenuRadioItem>
          {mine.map((team) => (
            <DropdownMenuRadioItem key={team.id} value={team.id}>
              {team.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
