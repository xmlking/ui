import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { toast } from "@ui-sdk/react/toast";
import { UploadIcon } from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button, buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import { Checkbox } from "@/registry/ui-sdk/components/ui/checkbox";
import { Input } from "@/registry/ui-sdk/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui-sdk/components/ui/select";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/ui-sdk/components/ui/table";

import { FileInputTrigger } from "@ui-sdk/react/file-input";

import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import { ConfirmDialog, FormDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type {
  FullOrganization,
  OrganizationClient,
  OrganizationMember,
  OrganizationTeamsClient,
  Team,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import {
  organizationKeys,
  useActiveMember,
  useActiveOrganization,
  useActiveOrganizationId,
  useCan,
} from "@/registry/ui-sdk/components/auth/organization/organization-queries";
import {
  OrganizationLogo,
  PageNav,
  useOrganizationText,
  useRoleName,
} from "@/registry/ui-sdk/components/auth/organization/organization-shared";
import {
  ORGANIZATIONS_TAB,
  useSlugCheck,
} from "@/registry/ui-sdk/components/auth/organization/organizations-tab";
import { PictureCropper } from "@/registry/ui-sdk/components/auth/settings/change-avatar-card";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import { FileUpload, FileUploadDropzone } from "@/registry/ui-sdk/components/sumo/file-upload";
import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

type Props = { client: OrganizationClient; organization: FullOrganization };

function LogoField({ client, organization }: Props) {
  const text = useOrganizationText();
  const [file, setFile] = React.useState<File>();
  const remove = useAuthMutation(
    () => client.organization.update({ data: { logo: "" }, organizationId: organization.id }),
    { successMessage: text.logoSaved },
  );
  if (file) {
    return (
      <PictureCropper
        file={file}
        onDone={() => setFile(undefined)}
        onSave={(logo) =>
          client.organization.update({ data: { logo }, organizationId: organization.id })
        }
        shape="rectangle"
        successMessage={text.logoSaved}
      />
    );
  }
  return (
    <FileUpload accept="image/*" onValueChange={(files) => setFile(files[0])} value={[]}>
      <FileUploadDropzone className="flex-row justify-start gap-4 border-solid px-4 py-4 text-start">
        <OrganizationLogo className="size-14" organization={organization} size="lg" />
        <FileInputTrigger render={<Button size="sm" type="button" variant="outline" />}>
          <UploadIcon aria-hidden="true" data-icon="inline-start" />
          {text.chooseLogo}
        </FileInputTrigger>
        {organization.logo && (
          <Button
            disabled={remove.isPending}
            onClick={() => remove.mutate()}
            size="sm"
            type="button"
            variant="ghost"
          >
            {text.removeLogo}
          </Button>
        )}
      </FileUploadDropzone>
    </FileUpload>
  );
}

/** The organization's logo, name and slug; read-only for members who can't update it. */
export function OrganizationProfileCard({ client, organization }: Props) {
  const { common } = useAuth().localization;
  const text = useOrganizationText();
  const can = useCan(client);
  const editable = can({ organization: ["update"] });
  const slug = useSlugCheck(client);
  const submitError = useSubmitError({ ORGANIZATION_SLUG_ALREADY_TAKEN: "slug" });
  const update = useAuthMutation(
    (_client, data: { name: string; slug: string }) =>
      client.organization.update({ data, organizationId: organization.id }),
    { toastErrors: false, successMessage: text.saved },
  );
  const form = useAuthForm({
    defaultValues: { orgName: organization.name, slug: organization.slug },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          orgName: value.orgName.trim() ? undefined : text.nameRequired,
          slug: slug.validate(value.slug),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await update.mutateAsync({ name: value.orgName.trim(), slug: value.slug.trim() });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ value, formApi }) => formApi.reset(value),
  });
  return (
    <form.AppForm>
      <SettingsCard
        action={editable && <form.SubmitButton>{common.save}</form.SubmitButton>}
        description={text.profileDescription}
        title={text.profileTitle}
      >
        <div className="flex flex-col gap-6">
          {editable ? (
            <LogoField client={client} organization={organization} />
          ) : (
            <OrganizationLogo className="size-14" organization={organization} size="lg" />
          )}
          <form.FormWrapper>
            <form.AppField name="orgName">
              {(field) => (
                <field.TextField
                  autoComplete="organization"
                  disabled={!editable}
                  label={text.name}
                />
              )}
            </form.AppField>
            <form.AppField
              name="slug"
              validators={{
                onChangeAsyncDebounceMs: 400,
                onChangeAsync: ({ value }) => slug.available(value.trim(), organization.slug),
              }}
            >
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  description={text.slugDescription}
                  disabled={!editable}
                  label={text.slug}
                  spellCheck={false}
                />
              )}
            </form.AppField>
            <form.FormError />
          </form.FormWrapper>
        </div>
      </SettingsCard>
    </form.AppForm>
  );
}

const PAGE_SIZE = 10;

type MemberRow = OrganizationMember & {
  self: boolean;
  /** An owner, as seen by someone who isn't one: only owners manage owners. */
  locked: boolean;
};

const isOwner = (role: string | undefined) =>
  Boolean(role?.split(",").some((one) => one.trim() === "owner"));

function RoleSelect({
  client,
  member,
  roles,
  disabled,
}: {
  client: OrganizationClient;
  member: MemberRow;
  roles: string[];
  disabled: boolean;
}) {
  const text = useOrganizationText();
  const roleName = useRoleName();
  const ownerPicker = isOwner(useActiveMember(client)?.role) || isOwner(member.role);
  const change = useAuthMutation(
    (_client, role: string) =>
      client.organization.updateMemberRole({
        memberId: member.id,
        role,
        organizationId: member.organizationId,
      }),
    {
      onSuccess: (_data, role) =>
        toast.success(format(text.roleChanged, { name: member.user.name, role: roleName(role) })),
    },
  );
  const options = (roles.includes(member.role) ? roles : [member.role, ...roles]).filter(
    // Only an owner makes owners; the server refuses the rest.
    (role) => role !== "owner" || ownerPicker,
  );
  if (disabled) return <span>{roleName(member.role)}</span>;
  return (
    <Select
      disabled={change.isPending}
      items={options.map((role) => ({ value: role, label: roleName(role) }))}
      onValueChange={(role) => {
        if (typeof role === "string" && role !== member.role) change.mutate(role);
      }}
      value={member.role}
    >
      <SelectTrigger aria-label={format(text.changeRole, { name: member.user.name })} size="sm">
        <SelectValue />
      </SelectTrigger>
      {/* The style's duration-100 transitions every property (transition-property defaults to all), so the origin eases in and the popup drifts as it opens; transition-none leaves only its keyframe animation. */}
      <SelectContent className="transition-none data-starting-style:opacity-0">
        {options.map((role) => (
          <SelectItem key={role} value={role}>
            {roleName(role)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function RemoveMember({ client, member }: { client: OrganizationClient; member: MemberRow }) {
  const text = useOrganizationText();
  const name = member.user.name;
  const remove = useAuthMutation(
    () =>
      client.organization.removeMember({
        memberIdOrEmail: member.id,
        organizationId: member.organizationId,
      }),
    { toastErrors: false, successMessage: format(text.removed, { name }) },
  );
  return (
    <ConfirmDialog
      confirm={text.remove}
      description={text.removeDescription}
      onConfirm={() => remove.mutateAsync()}
      title={format(text.removeTitle, { name })}
      trigger={
        <Button aria-label={format(text.removeMember, { name })} size="sm" variant="ghost">
          {text.remove}
        </Button>
      }
    />
  );
}

function ColumnHeader({ name }: { name: "member" | "role" }) {
  const text = useOrganizationText();
  return name === "member" ? text.member : text.role;
}

type MemberTableContext = {
  client: OrganizationClient;
  roles: string[];
  canUpdate: boolean;
  canRemove: boolean;
  selected: Set<string>;
  toggle: (id: string, on: boolean) => void;
};

const MemberTable = React.createContext<MemberTableContext | null>(null);
const useMemberTable = () => React.use(MemberTable)!;

function SelectCell({ member }: { member: MemberRow }) {
  const text = useOrganizationText();
  const { selected, toggle, canRemove } = useMemberTable();
  if (!canRemove || member.self || member.locked) return null;
  return (
    <Checkbox
      aria-label={format(text.selectMember, { name: member.user.name })}
      checked={selected.has(member.id)}
      onCheckedChange={(checked) => toggle(member.id, checked === true)}
    />
  );
}

function MemberCell({ member }: { member: MemberRow }) {
  const text = useOrganizationText();
  return (
    <span className="flex items-center gap-3">
      <UserAvatar user={member.user} />
      <span className="grid min-w-0 leading-tight">
        <span className="flex items-center gap-2 truncate font-medium">
          {member.user.name}
          {member.self && <Badge variant="secondary">{text.you}</Badge>}
        </span>
        <span className="truncate text-xs text-muted-foreground">{member.user.email}</span>
      </span>
    </span>
  );
}

function RoleCell({ member }: { member: MemberRow }) {
  const { client, roles, canUpdate } = useMemberTable();
  return (
    <RoleSelect
      client={client}
      disabled={!canUpdate || member.self || member.locked}
      member={member}
      roles={roles}
    />
  );
}

function ActionsCell({ member }: { member: MemberRow }) {
  const { client, canRemove } = useMemberTable();
  if (!canRemove || member.self || member.locked) return null;
  return <RemoveMember client={client} member={member} />;
}

const features = tableFeatures({});
const column = createColumnHelper<typeof features, MemberRow>();
const columns = column.columns([
  column.display({ id: "select", cell: ({ row }) => <SelectCell member={row.original} /> }),
  column.display({
    id: "member",
    header: () => <ColumnHeader name="member" />,
    cell: ({ row }) => <MemberCell member={row.original} />,
  }),
  column.accessor("role", {
    header: () => <ColumnHeader name="role" />,
    cell: ({ row }) => <RoleCell member={row.original} />,
  }),
  column.display({ id: "actions", cell: ({ row }) => <ActionsCell member={row.original} /> }),
]);
const NO_MEMBERS: MemberRow[] = [];

/**
 * The members, a page at a time, in a TanStack Table: their role, changeable by those allowed
 * to, and removal one at a time or by selection.
 */
export function MembersCard({
  client,
  organization,
  roles,
  teams,
}: Props & { roles: string[]; teams?: Team[] }) {
  const text = useOrganizationText();
  const userId = useSession().data?.user.id;
  const can = useCan(client);
  const iAmOwner = isOwner(useActiveMember(client)?.role);
  const [page, setPage] = React.useState(0);
  const [selected, setSelected] = React.useState<Set<string>>(() => new Set());
  const members = useQuery({
    queryKey: organizationKeys.members(organization.id, page, PAGE_SIZE),
    queryFn: () =>
      unwrap(
        client.organization.listMembers({
          query: { organizationId: organization.id, limit: PAGE_SIZE, offset: page * PAGE_SIZE },
        }),
      ),
    placeholderData: (previous) => previous,
  });
  const data: MemberRow[] =
    members.data?.members.map((member) => ({
      ...member,
      self: member.userId === userId,
      locked: !iAmOwner && isOwner(member.role),
    })) ?? NO_MEMBERS;
  const pages = Math.max(1, Math.ceil((members.data?.total ?? 0) / PAGE_SIZE));
  const table = useTable({ features, columns, data, getRowId: (member) => member.id });
  const canRemove = can({ member: ["delete"] });
  const selectable = data
    .filter((member) => !member.self && !member.locked)
    .map((member) => member.id);
  const allSelected = selectable.length > 0 && selectable.every((id) => selected.has(id));

  const removeSelected = useAuthMutation(
    async (_client, ids: string[]) => {
      for (const id of ids) {
        const result = await client.organization.removeMember({
          memberIdOrEmail: id,
          organizationId: organization.id,
        });
        if (result.error) return result;
      }
      return { data: ids.length, error: null };
    },
    {
      toastErrors: false,
      onSuccess: (count) => {
        setSelected(new Set());
        toast.success(format(text.removedCount, { count: Number(count) }));
      },
    },
  );

  const context: MemberTableContext = {
    client,
    roles,
    canUpdate: can({ member: ["update"] }),
    canRemove,
    selected,
    toggle: (id, on) =>
      setSelected((current) => {
        const next = new Set(current);
        if (on) next.add(id);
        else next.delete(id);
        return next;
      }),
  };

  return (
    <SettingsCard
      action={
        <>
          {selected.size > 0 && (
            <ConfirmDialog
              confirm={text.remove}
              description={text.removeDescription}
              onConfirm={() => removeSelected.mutateAsync([...selected])}
              title={format(text.removeSelectedTitle, { count: selected.size })}
              trigger={
                <Button variant="destructive">
                  {format(text.removeSelected, { count: selected.size })}
                </Button>
              }
            />
          )}
          {can({ invitation: ["create"] }) && (
            <InviteMemberDialog
              client={client}
              organization={organization}
              roles={roles}
              teams={teams}
            />
          )}
        </>
      }
      description={text.membersDescription}
      title={text.membersTitle}
    >
      {members.isPending ? (
        <Skeleton className="h-32" />
      ) : (
        <MemberTable value={context}>
          <Table aria-label={text.membersTitle}>
            <TableHeader>
              {table.getHeaderGroups().map((group) => (
                <TableRow key={group.id}>
                  {group.headers.map((header) => (
                    <TableHead
                      className={header.id === "select" ? "w-8" : undefined}
                      key={header.id}
                    >
                      {header.id === "select" ? (
                        canRemove &&
                        selectable.length > 0 && (
                          <Checkbox
                            aria-label={text.selectAll}
                            checked={allSelected}
                            onCheckedChange={(checked) =>
                              setSelected(checked === true ? new Set(selectable) : new Set())
                            }
                          />
                        )
                      ) : header.isPlaceholder ? null : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows.map((row) => (
                <TableRow data-state={selected.has(row.id) ? "selected" : undefined} key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <TableCell
                      className={cell.column.id === "actions" ? "text-end" : undefined}
                      key={cell.id}
                    >
                      <table.FlexRender cell={cell} />
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <PageNav
            label={text.membersTitle}
            onPage={(next) => {
              setSelected(new Set());
              setPage(next);
            }}
            page={page}
            pages={pages}
          />
        </MemberTable>
      )}
    </SettingsCard>
  );
}

/** Invites someone by email with a role; better-auth emails them a link to accept. */
export function InviteMemberDialog({
  client,
  organization,
  roles,
  teams,
}: Props & { roles: string[]; teams?: Team[] }) {
  const text = useOrganizationText();
  const [open, setOpen] = React.useState(false);
  const roleName = useRoleName();
  const check = useAuthValidators();
  const submitError = useSubmitError({
    USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION: "inviteEmail",
    USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION: "inviteEmail",
    INVALID_EMAIL: "inviteEmail",
  });
  const invite = useAuthMutation(
    (_client, value: { inviteEmail: string; role: string; team: string }) =>
      client.organization.inviteMember({
        email: value.inviteEmail,
        // Custom roles, from dynamic access control, are names too.
        role: value.role as "member",
        organizationId: organization.id,
        teamId: value.team === NO_TEAM ? undefined : value.team,
      }),
    {
      toastErrors: false,
      onSuccess: (_data, value) => {
        setOpen(false);
        toast.success(format(text.invited, { email: value.inviteEmail }));
      },
    },
  );
  const invitable = roles.filter((role) => role !== "owner");
  const form = useAuthForm({
    defaultValues: {
      inviteEmail: "",
      role: invitable.includes("member") ? "member" : invitable[0],
      team: NO_TEAM,
    },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ inviteEmail: check.email(value.inviteEmail) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await invite.mutateAsync({
            inviteEmail: value.inviteEmail.trim(),
            role: value.role ?? "member",
            team: value.team ?? NO_TEAM,
          });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ formApi, value }) =>
      formApi.reset({ inviteEmail: "", role: value.role, team: value.team }),
  });
  return (
    <form.AppForm>
      <FormDialog
        description={text.inviteDescription}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) form.reset();
        }}
        open={open}
        submit={<form.SubmitButton>{text.inviteSubmit}</form.SubmitButton>}
        title={text.inviteTitle}
        trigger={<Button>{text.invite}</Button>}
      >
        <form.FormWrapper>
          <div className="grid gap-4">
            <form.AppField name="inviteEmail">
              {(field) => (
                <field.TextField autoComplete="off" label={text.inviteEmail} type="email" />
              )}
            </form.AppField>
            <form.AppField name="role">
              {(field) => (
                <field.SelectField
                  label={text.inviteRole}
                  options={invitable.map((role) => ({ value: role, label: roleName(role) }))}
                />
              )}
            </form.AppField>
            {teams && teams.length > 0 && (
              <form.AppField name="team">
                {(field) => (
                  <field.SelectField
                    label={text.inviteTeam}
                    options={[
                      { value: NO_TEAM, label: text.noTeam },
                      ...teams.map((team) => ({ value: team.id, label: team.name })),
                    ]}
                  />
                )}
              </form.AppField>
            )}
          </div>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

// A select needs a value for "none"; better-auth takes no `teamId` for it.
const NO_TEAM = "none";

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** The invitations not answered yet, each with the role it offers, to cancel. */
export function InvitationsCard({ client, organization, teams }: Props & { teams?: Team[] }) {
  const text = useOrganizationText();
  const roleName = useRoleName();
  const can = useCan(client);
  const pending = organization.invitations.filter((invitation) => invitation.status === "pending");
  return (
    <SettingsCard description={text.invitationsDescription} title={text.invitationsTitle}>
      {pending.length === 0 ? (
        <p className="text-sm text-muted-foreground">{text.invitationsEmpty}</p>
      ) : (
        <ul aria-label={text.invitationsTitle} className="divide-y">
          {pending.map((invitation) => (
            <InvitationRow
              canCancel={can({ invitation: ["cancel"] })}
              client={client}
              email={invitation.email}
              expires={format(text.expires, {
                date: dateFormat.format(new Date(invitation.expiresAt)),
              })}
              id={invitation.id}
              key={invitation.id}
              role={[
                roleName(invitation.role),
                teams?.find((team) => team.id === invitation.teamId)?.name,
              ]
                .filter(Boolean)
                .join(" · ")}
            />
          ))}
        </ul>
      )}
    </SettingsCard>
  );
}

function InvitationRow({
  client,
  id,
  email,
  role,
  expires,
  canCancel,
}: {
  client: OrganizationClient;
  id: string;
  email: string;
  role: string;
  expires: string;
  canCancel: boolean;
}) {
  const text = useOrganizationText();
  const cancel = useAuthMutation(() => client.organization.cancelInvitation({ invitationId: id }), {
    successMessage: format(text.canceled, { email }),
  });
  return (
    <li className="flex items-center gap-3 py-3">
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate font-medium">{email}</span>
        <span className="truncate text-xs text-muted-foreground">
          {role} · {expires}
        </span>
      </span>
      {canCancel && (
        <Button
          aria-busy={cancel.isPending || undefined}
          aria-label={format(text.cancelInvitation, { email })}
          disabled={cancel.isPending}
          onClick={() => cancel.mutate()}
          size="sm"
          variant="ghost"
        >
          {cancel.isPending && <Spinner data-icon="inline-start" />}
          {text.cancel}
        </Button>
      )}
    </li>
  );
}

/** Leaving, for anyone, and deleting, for those allowed to, typing the slug to confirm. */
export function OrganizationDangerCard({ client, organization }: Props) {
  const text = useOrganizationText();
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const can = useCan(client);
  const [typed, setTyped] = React.useState("");
  const done = () => navigate({ href: paths.settingsTab(ORGANIZATIONS_TAB) });
  const name = organization.name;
  const leave = useAuthMutation(
    () => client.organization.leave({ organizationId: organization.id }),
    { toastErrors: false, successMessage: format(text.left, { name }), onSuccess: done },
  );
  const remove = useAuthMutation(
    () => client.organization.delete({ organizationId: organization.id }),
    { toastErrors: false, successMessage: format(text.deleted, { name }), onSuccess: done },
  );
  return (
    <SettingsCard
      action={
        <>
          <ConfirmDialog
            confirm={text.leave}
            description={format(text.leaveConfirm, { name })}
            onConfirm={() => leave.mutateAsync()}
            title={format(text.leaveTitle, { name })}
            trigger={<Button variant="outline">{text.leave}</Button>}
          />
          {can({ organization: ["delete"] }) && (
            <ConfirmDialog
              confirm={text.delete}
              description={format(text.deleteConfirm, { name })}
              onConfirm={() => remove.mutateAsync()}
              ready={typed === organization.slug}
              title={format(text.deleteTitle, { name })}
              trigger={
                <Button onClick={() => setTyped("")} variant="destructive">
                  {text.delete}
                </Button>
              }
            >
              <label className="grid gap-1.5 text-sm">
                {format(text.deleteConfirmLabel, { slug: organization.slug })}
                <Input
                  autoComplete="off"
                  onChange={(event) => setTyped(event.target.value)}
                  spellCheck={false}
                  value={typed}
                />
              </label>
            </ConfirmDialog>
          )}
        </>
      }
      className="border-destructive/40"
      description={text.dangerDescription}
      title={text.dangerTitle}
    />
  );
}

/** Without an active organization, a pointer to the Organizations tab. */
export function NoActiveOrganization({ canCreate = true }: { canCreate?: boolean }) {
  const text = useOrganizationText();
  const paths = useAuthPaths();
  return (
    <SettingsCard
      description={canCreate ? text.noActive : text.noActiveNoCreate}
      title={text.noActiveTitle}
    >
      <RouterLink
        className={buttonVariants({ variant: "outline" })}
        href={paths.settingsTab(ORGANIZATIONS_TAB)}
      >
        {text.goToOrganizations}
      </RouterLink>
    </SettingsCard>
  );
}

/**
 * The Organization tab: the active organization's profile, members, invitations, then any
 * `extra` cards, like teams and roles, and last, leaving or deleting it.
 */
export function OrganizationSettings({
  client,
  roles,
  teamsClient,
  extra,
  canCreate = true,
}: {
  client: OrganizationClient;
  roles: string[];
  /** Whether this user may create organizations, for the hint without an active one. */
  canCreate?: boolean;
  /** With teams on: invitations can put the invitee in a team. */
  teamsClient?: OrganizationTeamsClient;
  extra?: (organization: FullOrganization) => React.ReactNode;
}) {
  const activeId = useActiveOrganizationId();
  const organization = useActiveOrganization(client);
  const teams = useQuery({
    queryKey: organizationKeys.teams(activeId),
    queryFn: () =>
      unwrap(teamsClient!.organization.listTeams({ query: { organizationId: activeId! } })),
    enabled: Boolean(teamsClient && activeId),
  }).data;
  if (!activeId) return <NoActiveOrganization canCreate={canCreate} />;
  if (organization.isPending) return <Skeleton className="h-64" />;
  if (!organization.data) return <NoActiveOrganization canCreate={canCreate} />;
  const props = { client, organization: organization.data };
  return (
    <>
      <OrganizationProfileCard key={`${organization.data.id}:profile`} {...props} />
      <MembersCard key={`${organization.data.id}:members`} {...props} roles={roles} teams={teams} />
      <InvitationsCard {...props} teams={teams} />
      {extra?.(organization.data)}
      <OrganizationDangerCard {...props} />
    </>
  );
}
