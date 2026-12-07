import { useQuery } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import {
  ChevronDownIcon,
  LogInIcon,
  PlusIcon,
  SettingsIcon,
  UserPlusIcon,
  UsersRoundIcon,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/registry/ui-sdk/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui-sdk/components/ui/select";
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
import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import {
  PageNav,
  usePage,
} from "@/registry/ui-sdk/components/auth/organization/organization-shared";
import {
  ConfirmDialog,
  FormDialog,
  useParamDialog,
} from "@/registry/ui-sdk/components/auth/auth-dialog";
import { ORGANIZATION_TAB } from "@/registry/ui-sdk/components/auth/organization/organizations-tab";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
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
  showMembers: "Show the members of {name}",
  addButton: "Add member",
  addDescription: "Choose someone in the organization who isn't in the team yet.",
  member: "Member",
  rename: "Rename",
  renameTeam: "Rename {name}",
  renameTitle: "Rename {name}",
  renamed: "Renamed the team to {name}.",
  yours: "Your team",
  full: "This team is full.",
  everyoneIn:
    "Everyone in the organization is in this team. Invite people to the organization to add them here.",
  activeTeamRemoval: "It's your active team. Switch to another team before deleting it.",
  lastTeamRemoval: "An organization keeps at least one team.",
  hidden: "Only the team's members can see who's in it.",
  hiddenJoin: "Only the team's members can see who's in it. Join it to see and manage them.",
  join: "Join",
  joinTeam: "Join {team}",
  joined: "You joined {team}.",
  noMembers: "No one in this team yet.",
  addTo: "Add to {team}",
  addPlaceholder: "Add a member…",
  add: "Add",
  added: "Added {name} to {team}.",
  remove: "Remove",
  removeFrom: "Remove {name} from {team}",
  removed: "Removed {name} from {team}.",
  name: "Name",
  delete: "Delete",
  deleteTeam: "Delete {name}",
  deleteTitle: "Delete the {name} team?",
  deleteDescription: "Its members stay in the organization; only the team goes.",
  deleted: "Deleted {name}.",
  switch: "Team",
  manage: "Manage teams",
  createTeam: "Create a team",
  noTeam: "No team",
  switched: "Switched to {name}.",
};

const useTeamsText = () => useLocalization("teams", teamsText);

const NEW_TEAM_PARAM = "new-team";

type Member = FullOrganization["members"][number];

/** Team rules from the server's `teams` options, which the card follows. */
export type TeamOptions = {
  /** Match `teams.maximumMembersPerTeam`: adding stops at the limit. */
  maximumMembersPerTeam?: number;
  /** Match `teams.allowRemovingAllTeams`; without it the last team can't be deleted. */
  allowRemovingAllTeams?: boolean;
};

const TEAMS_PAGE = 10;
const MEMBERS_PAGE = 8;

function TeamMemberRow({
  client,
  team,
  member,
  organization,
  removable,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  member: Member;
  organization: FullOrganization;
  removable: boolean;
}) {
  const text = useTeamsText();
  const names = { name: member.user.name, team: team.name };
  const remove = useAuthMutation(
    () => client.organization.removeTeamMember({ teamId: team.id, userId: member.userId }),
    {
      invalidates: [organizationKeys.teams(organization.id)],
      successMessage: format(text.removed, names),
    },
  );
  return (
    <li className="flex items-center gap-3 py-2">
      <UserAvatar size="sm" user={member.user} />
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate text-sm font-medium">{member.user.name}</span>
        <span className="truncate text-xs text-muted-foreground">{member.user.email}</span>
      </span>
      {removable && (
        <Button
          aria-busy={remove.isPending || undefined}
          aria-label={format(text.removeFrom, names)}
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
          size="sm"
          variant="ghost"
        >
          {remove.isPending && <Spinner data-icon="inline-start" />}
          {text.remove}
        </Button>
      )}
    </li>
  );
}

/**
 * A team's members, and the organization's members who aren't in it. Only for a team the
 * user is in: better-auth shows a team's members to its own members only, whatever their role.
 */
function useTeamMembers(
  client: OrganizationTeamsClient,
  team: Team,
  organization: FullOrganization,
) {
  const members = useQuery({
    queryKey: [...organizationKeys.teams(organization.id), team.id, "members"],
    queryFn: () => unwrap(client.organization.listTeamMembers({ query: { teamId: team.id } })),
  });
  const inTeam = new Set(members.data?.map((member) => member.userId));
  return {
    pending: members.isPending,
    people: organization.members.filter((member) => inTeam.has(member.userId)),
    others: organization.members.filter((member) => !inTeam.has(member.userId)),
  };
}

/** The team's members, a page at a time, under its row once it's expanded. */
function TeamMembersList({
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
  // What better-auth checks for removing someone from a team: deleting a member.
  const canRemove = can({ member: ["delete"] });
  const { pending, people } = useTeamMembers(client, team, organization);
  const paged = usePage(people, MEMBERS_PAGE);
  const listLabel = format(text.members, { name: team.name });
  if (pending) return <Skeleton className="ms-11 mt-2 h-16" />;
  return (
    <div className="ps-11 pt-1">
      {people.length === 0 ? (
        <p className="py-2 text-sm text-muted-foreground">{text.noMembers}</p>
      ) : (
        <>
          <ul aria-label={listLabel} className="divide-y">
            {paged.items.map((member) => (
              <TeamMemberRow
                client={client}
                key={member.id}
                member={member}
                organization={organization}
                removable={canRemove}
                team={team}
              />
            ))}
          </ul>
          <PageNav label={listLabel} onPage={paged.setPage} page={paged.page} pages={paged.pages} />
        </>
      )}
    </div>
  );
}

/**
 * Adds an organization member to the team, in a dialog: only people not in it yet, or why
 * there's nobody to add.
 */
function AddTeamMemberDialog({
  client,
  team,
  organization,
  options,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
  options: TeamOptions;
}) {
  const { localization } = useAuth();
  const { common } = localization;
  const text = useTeamsText();
  const [open, setOpen] = React.useState(false);
  const [userId, setUserId] = React.useState<string | null>(null);
  const { people, others } = useTeamMembers(client, team, organization);
  const picked = others.find((member) => member.userId === userId);
  const full =
    options.maximumMembersPerTeam !== undefined && people.length >= options.maximumMembersPerTeam;
  const add = useAuthMutation(
    (_client, member: Member) =>
      client.organization.addTeamMember({ teamId: team.id, userId: member.userId }),
    {
      invalidates: [organizationKeys.teams(organization.id)],
      toastErrors: false,
      onSuccess: (_data, member) => {
        setOpen(false);
        setUserId(null);
        toast.success(format(text.added, { name: member.user.name, team: team.name }));
      },
    },
  );
  const blocked = full ? text.full : others.length === 0 ? text.everyoneIn : undefined;
  return (
    <Dialog
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setUserId(null);
          add.reset();
        }
      }}
      open={open}
    >
      <DialogTrigger
        render={
          <Button aria-label={format(text.addTo, { team: team.name })} size="sm" variant="ghost" />
        }
      >
        <UserPlusIcon aria-hidden="true" data-icon="inline-start" />
        {text.addButton}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{format(text.addTo, { team: team.name })}</DialogTitle>
          <DialogDescription>{text.addDescription}</DialogDescription>
        </DialogHeader>
        {blocked ? (
          <p className="text-sm text-muted-foreground" role="status">
            {blocked}
          </p>
        ) : (
          <Select
            items={others.map((member) => ({ value: member.userId, label: member.user.name }))}
            onValueChange={(value) => setUserId(typeof value === "string" ? value : null)}
            value={userId}
          >
            <SelectTrigger aria-label={text.member} className="w-full">
              <SelectValue placeholder={text.addPlaceholder} />
            </SelectTrigger>
            {/* The style's duration-100 transitions every property (transition-property defaults to all), so the origin eases in and the popup drifts as it opens; transition-none leaves only its keyframe animation. */}
            <SelectContent alignItemWithTrigger={false} className="transition-none">
              {others.map((member) => (
                <SelectItem key={member.userId} value={member.userId}>
                  {member.user.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {add.error && (
          <p className="text-sm text-destructive" role="alert">
            {errorMessage(add.error, localization)}
          </p>
        )}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{common.cancel}</DialogClose>
          {!blocked && (
            <Button
              aria-busy={add.isPending || undefined}
              disabled={!picked || add.isPending}
              onClick={() => picked && add.mutate(picked)}
            >
              {add.isPending && <Spinner data-icon="inline-start" />}
              {text.add}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function RenameTeamDialog({
  client,
  team,
  organization,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
}) {
  const { common } = useLocalization();
  const text = useTeamsText();
  const [open, setOpen] = React.useState(false);
  const submitError = useSubmitError({ TEAM_ALREADY_EXISTS: "teamName" });
  const rename = useAuthMutation(
    (_client, name: string) => client.organization.updateTeam({ teamId: team.id, data: { name } }),
    {
      invalidates: [organizationKeys.teams(organization.id)],
      toastErrors: false,
      onSuccess: (_data, name) => {
        setOpen(false);
        toast.success(format(text.renamed, { name }));
      },
    },
  );
  const form = useAuthForm({
    defaultValues: { teamName: team.name },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ teamName: value.teamName.trim() ? undefined : text.nameRequired }),
      onSubmitAsync: async ({ value }) => {
        if (value.teamName.trim() === team.name) {
          setOpen(false);
          return undefined;
        }
        try {
          await rename.mutateAsync(value.teamName.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  return (
    <form.AppForm>
      <FormDialog
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) form.reset({ teamName: team.name });
        }}
        open={open}
        submit={<form.SubmitButton>{common.save}</form.SubmitButton>}
        title={format(text.renameTitle, { name: team.name })}
        trigger={
          <Button
            aria-label={format(text.renameTeam, { name: team.name })}
            size="sm"
            variant="ghost"
          >
            {text.rename}
          </Button>
        }
      >
        <form.FormWrapper>
          <form.AppField name="teamName">
            {(field) => <field.TextField autoComplete="off" label={text.name} />}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

/** Deletes the team after asking; disabled, saying why, for the active team or the last one. */
function DeleteTeam({
  client,
  team,
  organization,
  teamCount,
  options,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
  teamCount: number;
  options: TeamOptions;
}) {
  const text = useTeamsText();
  const session = useSession().data?.session as { activeTeamId?: string | null } | undefined;
  const reasonId = React.useId();
  const remove = useAuthMutation(
    () => client.organization.removeTeam({ teamId: team.id, organizationId: organization.id }),
    { toastErrors: false, successMessage: format(text.deleted, { name: team.name }) },
  );
  const blocked =
    session?.activeTeamId === team.id
      ? text.activeTeamRemoval
      : !options.allowRemovingAllTeams && teamCount <= 1
        ? text.lastTeamRemoval
        : undefined;
  return (
    <>
      <ConfirmDialog
        confirm={text.delete}
        description={text.deleteDescription}
        onConfirm={() => remove.mutateAsync()}
        title={format(text.deleteTitle, { name: team.name })}
        trigger={
          <Button
            aria-describedby={blocked ? reasonId : undefined}
            aria-label={format(text.deleteTeam, { name: team.name })}
            disabled={Boolean(blocked)}
            size="sm"
            title={blocked}
            variant="ghost"
          >
            {text.delete}
          </Button>
        }
      />
      {blocked && (
        <span className="sr-only" id={reasonId}>
          {blocked}
        </span>
      )}
    </>
  );
}

/** Joins a team the user isn't in, to see and manage its members. */
function JoinTeam({
  client,
  team,
  organization,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
}) {
  const text = useTeamsText();
  const userId = useSession().data?.user.id;
  const join = useAuthMutation(
    () => client.organization.addTeamMember({ teamId: team.id, userId: userId ?? "" }),
    {
      invalidates: [organizationKeys.teams(organization.id)],
      successMessage: format(text.joined, { team: team.name }),
    },
  );
  return (
    <Button
      aria-busy={join.isPending || undefined}
      aria-label={format(text.joinTeam, { team: team.name })}
      disabled={!userId || join.isPending}
      onClick={() => join.mutate()}
      size="sm"
      variant="ghost"
    >
      {join.isPending ? (
        <Spinner data-icon="inline-start" />
      ) : (
        <LogInIcon aria-hidden="true" data-icon="inline-start" />
      )}
      {text.join}
    </Button>
  );
}

function TeamRow({
  client,
  team,
  organization,
  mine,
  teamCount,
  options,
}: {
  client: OrganizationTeamsClient;
  team: Team;
  organization: FullOrganization;
  mine: boolean;
  teamCount: number;
  options: TeamOptions;
}) {
  const text = useTeamsText();
  const can = useCan(client);
  const [open, setOpen] = React.useState(false);
  const props = { client, team, organization };
  return (
    <li className="py-2">
      <div className="flex flex-wrap items-center gap-1">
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
        <UsersRoundIcon aria-hidden="true" className="mx-1 size-4 text-muted-foreground" />
        <span className="min-w-0 flex-1 truncate font-medium">{team.name}</span>
        {mine && <Badge variant="secondary">{text.yours}</Badge>}
        {/* What better-auth checks for adding someone to a team, oneself too: updating a member. */}
        {can({ member: ["update"] }) &&
          (mine ? <AddTeamMemberDialog {...props} options={options} /> : <JoinTeam {...props} />)}
        {can({ team: ["update"] }) && <RenameTeamDialog {...props} />}
        {can({ team: ["delete"] }) && (
          <DeleteTeam {...props} options={options} teamCount={teamCount} />
        )}
      </div>
      {open &&
        (mine ? (
          <TeamMembersList {...props} />
        ) : (
          <p className="py-2 ps-11 text-sm text-muted-foreground">
            {can({ member: ["update"] }) ? text.hiddenJoin : text.hidden}
          </p>
        ))}
    </li>
  );
}

/**
 * The organization's teams, ten to a page. Expand one to see its members and remove them;
 * add members, rename and delete it from its row.
 */
export function TeamsCard({
  client,
  organization,
  options = {},
}: {
  client: OrganizationTeamsClient;
  organization: FullOrganization;
  options?: TeamOptions;
}) {
  const text = useTeamsText();
  const can = useCan(client);
  const teams = useQuery({
    queryKey: organizationKeys.teams(organization.id),
    queryFn: () =>
      unwrap(client.organization.listTeams({ query: { organizationId: organization.id } })),
  });
  const mine = useQuery({
    queryKey: [...organizationKeys.teams(organization.id), "mine"],
    queryFn: () => unwrap(client.organization.listUserTeams()),
  });
  const myTeams = new Set(mine.data?.map((team) => team.id));
  const paged = usePage(teams.data ?? [], TEAMS_PAGE);
  return (
    <SettingsCard
      action={
        can({ team: ["create"] }) && <NewTeamDialog client={client} organization={organization} />
      }
      description={text.description}
      title={text.title}
    >
      {/* Which teams are the user's decides each row: wait for both. */}
      {teams.isPending || mine.isPending ? (
        <Skeleton className="h-16" />
      ) : teams.data?.length ? (
        <div>
          <ul aria-label={text.title} className="divide-y">
            {paged.items.map((team) => (
              <TeamRow
                client={client}
                key={team.id}
                mine={myTeams.has(team.id)}
                options={options}
                organization={organization}
                team={team}
                teamCount={teams.data.length}
              />
            ))}
          </ul>
          <PageNav
            label={text.title}
            onPage={paged.setPage}
            page={paged.page}
            pages={paged.pages}
          />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{text.empty}</p>
      )}
    </SettingsCard>
  );
}

function NewTeamDialog({
  client,
  organization,
}: {
  client: OrganizationTeamsClient;
  organization: FullOrganization;
}) {
  const text = useTeamsText();
  // The user menu's "Create a team" links here with the param, and the dialog opens.
  const { open, setOpen } = useParamDialog(NEW_TEAM_PARAM);
  const submitError = useSubmitError({ TEAM_ALREADY_EXISTS: "teamName" });
  const create = useAuthMutation(
    (_client, name: string) =>
      client.organization.createTeam({ name, organizationId: organization.id }),
    {
      toastErrors: false,
      onSuccess: (_data, name) => {
        setOpen(false);
        toast.success(format(text.created, { name }));
      },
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
  });
  return (
    <form.AppForm>
      <FormDialog
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) form.reset();
        }}
        open={open}
        submit={<form.SubmitButton>{text.create}</form.SubmitButton>}
        title={text.newTeam}
        trigger={<Button variant="outline">{text.newTeam}</Button>}
      >
        <form.FormWrapper>
          <form.AppField name="teamName">
            {(field) => (
              <field.TextField
                autoComplete="off"
                label={text.name}
                placeholder={text.newTeamPlaceholder}
              />
            )}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

/**
 * The Team submenu of the UserButton: the user's teams in the active organization, a link to
 * manage them, and one to create a team for roles that may.
 */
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
  const can = useCan(client);
  const paths = useAuthPaths();
  const canCreate = can({ team: ["create"] });
  const settings = paths.settingsTab(ORGANIZATION_TAB);
  if (!organizationId) return null;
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
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<RouterLink href={settings} />}>
          <SettingsIcon aria-hidden="true" />
          {text.manage}
        </DropdownMenuItem>
        {canCreate && (
          <DropdownMenuItem render={<RouterLink href={`${settings}?${NEW_TEAM_PARAM}`} />}>
            <PlusIcon aria-hidden="true" />
            {text.createTeam}
          </DropdownMenuItem>
        )}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}
