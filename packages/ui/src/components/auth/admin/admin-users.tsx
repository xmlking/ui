import { keepPreviousData, queryOptions, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import {
  BanIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisIcon,
  KeyRoundIcon,
  LogOutIcon,
  SearchIcon,
  ShieldIcon,
  Trash2Icon,
  UserCheckIcon,
  VenetianMaskIcon,
} from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/registry/ui-sdk/components/ui/dropdown-menu";
import { Input } from "@/registry/ui-sdk/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui-sdk/components/ui/select";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/ui-sdk/components/ui/table";

import type { AdminClient, AdminUser } from "@/registry/ui-sdk/components/auth/admin/admin-client";
import { ConfirmDialog, FormDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { UserAvatar } from "@/registry/ui-sdk/components/auth/user-avatar";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { authKeys, useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const adminText = {
  tab: "Admin",
  title: "Users",
  description: "Everyone with an account: change roles, ban, reset passwords or sign in as them.",
  search: "Search users",
  searchBy: "Search by",
  byEmail: "Email",
  byName: "Name",
  user: "User",
  role: "Role",
  status: "Status",
  joined: "Joined",
  actions: "Actions for {name}",
  you: "You",
  active: "Active",
  banned: "Banned",
  bannedUntil: "Banned until {date}",
  empty: "No users match.",
  page: "Page {page} of {pages}",
  previous: "Previous page",
  next: "Next page",
  pages: "Users pages",
  roleAdmin: "Admin",
  roleUser: "User",
  createUser: "Create user",
  createTitle: "Create a user",
  createDescription: "They can sign in with this email and password right away.",
  createSubmit: "Create user",
  created: "Created {name}.",
  name: "Name",
  email: "Email",
  password: "Password",
  setRole: "Change role",
  setRoleTitle: "Change {name}'s role",
  roleSaved: "{name} is now {role}.",
  ban: "Ban",
  banTitle: "Ban {name}?",
  banDescription: "They're signed out everywhere and can't sign in until the ban ends.",
  banReason: "Reason",
  banReasonPlaceholder: "Spam",
  banDuration: "For",
  banForever: "Until lifted",
  banDays: "{days} days",
  banDay: "1 day",
  bannedToast: "Banned {name}.",
  unban: "Lift ban",
  unbanned: "Lifted {name}'s ban.",
  setPassword: "Set password",
  setPasswordTitle: "Set {name}'s password",
  setPasswordDescription: "Tell them the new password; their current sessions stay signed in.",
  newPassword: "New password",
  passwordSet: "Set {name}'s password.",
  revokeSessions: "Sign out everywhere",
  revokeTitle: "Sign {name} out everywhere?",
  revokeDescription: "Every device they're signed in on is signed out.",
  revokeConfirm: "Sign out",
  revoked: "Signed {name} out everywhere.",
  impersonate: "Sign in as them",
  remove: "Delete user",
  removeTitle: "Delete {name}?",
  removeDescription: "Their account and sessions are deleted. This can't be undone.",
  removeConfirm: "Delete",
  removed: "Deleted {name}.",
  impersonating: "You're signed in as {name}.",
  stopImpersonating: "Stop impersonating",
};

export type AdminOptions = {
  /** The roles to choose from, `["user", "admin"]` by default, with any custom ones. */
  roles?: string[];
  /** Users per page. */
  pageSize?: number;
  /** Where to go after signing in as someone; `"/"` by default. */
  impersonateRedirect?: string;
  /** Where to go after stopping; the Admin tab by default. */
  stopImpersonatingRedirect?: string;
};

const DEFAULT_ROLES = ["user", "admin"];
const BAN_DAYS = [1, 7, 30];
const FOREVER = "forever";

export function useAdminText() {
  return useLocalization("admin", adminText);
}

/** A role's name to show: the built-in ones from the text, custom ones as they're named. */
function useRoleName() {
  const text = useAdminText();
  const names: Record<string, string> = { admin: text.roleAdmin, user: text.roleUser };
  return (role: string | null | undefined) =>
    (role ?? "user")
      .split(",")
      .map((one) => names[one.trim()] ?? one.trim())
      .join(", ");
}

const usersKey = () => [...authKeys.all, "admin-users"] as const;

type UsersQuery = { search: string; field: "email" | "name"; page: number; pageSize: number };

export const adminUsersQueryOptions = (client: AdminClient, query: UsersQuery) =>
  queryOptions({
    queryKey: [...usersKey(), query],
    queryFn: () =>
      unwrap(
        client.admin.listUsers({
          query: {
            searchValue: query.search || undefined,
            searchField: query.field,
            searchOperator: "contains",
            limit: query.pageSize,
            offset: query.page * query.pageSize,
            sortBy: "createdAt",
            sortDirection: "desc",
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function CreateUserDialog({ client, roles }: { client: AdminClient; roles: string[] }) {
  const text = useAdminText();
  const roleName = useRoleName();
  const check = useAuthValidators();
  const [open, setOpen] = React.useState(false);
  const submitError = useSubmitError({
    USER_ALREADY_EXISTS: "newUserEmail",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "newUserEmail",
    INVALID_EMAIL: "newUserEmail",
    PASSWORD_TOO_SHORT: "newUserPassword",
    PASSWORD_TOO_LONG: "newUserPassword",
  });
  const create = useAuthMutation(
    (_client, value: { name: string; email: string; password: string; role: string }) =>
      client.admin.createUser({ ...value, role: value.role as "user" }),
    {
      invalidates: [usersKey()],
      toastErrors: false,
      onSuccess: (_data, value) => {
        setOpen(false);
        toast.success(format(text.created, { name: value.name }));
      },
    },
  );
  const defaults = {
    newUserName: "",
    newUserEmail: "",
    newUserPassword: "",
    newUserRole: roles[0] ?? "user",
  };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          newUserName: check.name(value.newUserName),
          newUserEmail: check.email(value.newUserEmail),
          newUserPassword: check.newPassword(value.newUserPassword),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await create.mutateAsync({
            name: value.newUserName.trim(),
            email: value.newUserEmail.trim(),
            password: value.newUserPassword,
            role: value.newUserRole,
          });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ formApi }) => formApi.reset(defaults),
  });
  return (
    <form.AppForm>
      <FormDialog
        description={text.createDescription}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) form.reset();
        }}
        open={open}
        submit={<form.SubmitButton>{text.createSubmit}</form.SubmitButton>}
        title={text.createTitle}
        trigger={<Button variant="outline">{text.createUser}</Button>}
      >
        <form.FormWrapper>
          <div className="grid gap-4">
            <form.AppField name="newUserName">
              {(field) => <field.TextField autoComplete="off" label={text.name} />}
            </form.AppField>
            <form.AppField name="newUserEmail">
              {(field) => <field.TextField autoComplete="off" label={text.email} type="email" />}
            </form.AppField>
            <form.AppField name="newUserPassword">
              {(field) => <field.PasswordField autoComplete="new-password" label={text.password} />}
            </form.AppField>
            <form.AppField name="newUserRole">
              {(field) => (
                <field.SelectField
                  label={text.role}
                  options={roles.map((role) => ({ value: role, label: roleName(role) }))}
                />
              )}
            </form.AppField>
          </div>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

type DialogProps = {
  client: AdminClient;
  user: AdminUser;
  name: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function SetRoleDialog({
  client,
  user,
  name,
  open,
  onOpenChange,
  roles,
}: DialogProps & { roles: string[] }) {
  const text = useAdminText();
  const { common } = useLocalization();
  const roleName = useRoleName();
  const submitError = useSubmitError();
  const setRole = useAuthMutation(
    (_client, role: string) => client.admin.setRole({ userId: user.id, role: role as "user" }),
    {
      invalidates: [usersKey()],
      toastErrors: false,
      onSuccess: (_data, role) => {
        onOpenChange(false);
        toast.success(format(text.roleSaved, { name, role: roleName(role) }));
      },
    },
  );
  const defaults = { userRole: user.role ?? "user" };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmitAsync: async ({ value }) => {
        try {
          await setRole.mutateAsync(value.userRole);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  // A role that isn't one of the choices, like several at once, still shows.
  const choices = roles.includes(defaults.userRole) ? roles : [defaults.userRole, ...roles];
  return (
    <form.AppForm>
      <FormDialog
        onOpenChange={(next) => {
          onOpenChange(next);
          if (next) form.reset(defaults);
        }}
        open={open}
        submit={<form.SubmitButton>{common.save}</form.SubmitButton>}
        title={format(text.setRoleTitle, { name })}
      >
        <form.FormWrapper>
          <form.AppField name="userRole">
            {(field) => (
              <field.SelectField
                label={text.role}
                options={choices.map((role) => ({ value: role, label: roleName(role) }))}
              />
            )}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

function BanDialog({ client, user, name, open, onOpenChange }: DialogProps) {
  const text = useAdminText();
  const submitError = useSubmitError();
  const ban = useAuthMutation(
    (_client, value: { reason: string; days: number | null }) =>
      client.admin.banUser({
        userId: user.id,
        banReason: value.reason || undefined,
        banExpiresIn: value.days === null ? undefined : value.days * 24 * 3600,
      }),
    {
      invalidates: [usersKey()],
      toastErrors: false,
      onSuccess: () => {
        onOpenChange(false);
        toast.success(format(text.bannedToast, { name }));
      },
    },
  );
  const defaults = { banReason: "", banDuration: FOREVER };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmitAsync: async ({ value }) => {
        try {
          await ban.mutateAsync({
            reason: value.banReason.trim(),
            days: value.banDuration === FOREVER ? null : Number(value.banDuration),
          });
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
        description={text.banDescription}
        onOpenChange={(next) => {
          onOpenChange(next);
          if (next) form.reset(defaults);
        }}
        open={open}
        submit={<form.SubmitButton variant="destructive">{text.ban}</form.SubmitButton>}
        title={format(text.banTitle, { name })}
      >
        <form.FormWrapper>
          <div className="grid gap-4">
            <form.AppField name="banReason">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  label={text.banReason}
                  placeholder={text.banReasonPlaceholder}
                />
              )}
            </form.AppField>
            <form.AppField name="banDuration">
              {(field) => (
                <field.SelectField
                  label={text.banDuration}
                  options={[
                    { value: FOREVER, label: text.banForever },
                    ...BAN_DAYS.map((days) => ({
                      value: String(days),
                      label: days === 1 ? text.banDay : format(text.banDays, { days }),
                    })),
                  ]}
                />
              )}
            </form.AppField>
          </div>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

function SetPasswordDialog({ client, user, name, open, onOpenChange }: DialogProps) {
  const text = useAdminText();
  const { common } = useLocalization();
  const check = useAuthValidators();
  const submitError = useSubmitError({
    PASSWORD_TOO_SHORT: "userNewPassword",
    PASSWORD_TOO_LONG: "userNewPassword",
  });
  const setPassword = useAuthMutation(
    (_client, newPassword: string) =>
      client.admin.setUserPassword({ userId: user.id, newPassword }),
    {
      invalidates: [usersKey()],
      toastErrors: false,
      onSuccess: () => {
        onOpenChange(false);
        toast.success(format(text.passwordSet, { name }));
      },
    },
  );
  const form = useAuthForm({
    defaultValues: { userNewPassword: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ userNewPassword: check.newPassword(value.userNewPassword) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await setPassword.mutateAsync(value.userNewPassword);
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
        description={text.setPasswordDescription}
        onOpenChange={(next) => {
          onOpenChange(next);
          if (next) form.reset();
        }}
        open={open}
        submit={<form.SubmitButton>{common.save}</form.SubmitButton>}
        title={format(text.setPasswordTitle, { name })}
      >
        <form.FormWrapper>
          <form.AppField name="userNewPassword">
            {(field) => (
              <field.PasswordField autoComplete="new-password" label={text.newPassword} />
            )}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

type RowDialog = "role" | "ban" | "password" | "revoke" | "remove";

/**
 * The dialogs a row's menu opens, rendered once, outside the table: ui-sdk dialogs render
 * where they're placed, and inside a cell they'd take on its alignment and wrapping.
 */
function UserDialogs({
  client,
  user,
  dialog,
  onDialog,
  roles,
}: {
  client: AdminClient;
  user: AdminUser;
  dialog: RowDialog | null;
  onDialog: (dialog: RowDialog | null) => void;
  roles: string[];
}) {
  const text = useAdminText();
  const name = user.name || user.email;
  const dialogProps = (which: RowDialog) => ({
    client,
    user,
    name,
    open: dialog === which,
    onOpenChange: (open: boolean) => onDialog(open ? which : null),
  });
  const revoke = useAuthMutation(() => client.admin.revokeUserSessions({ userId: user.id }), {
    invalidates: [usersKey()],
    toastErrors: false,
  });
  const remove = useAuthMutation(() => client.admin.removeUser({ userId: user.id }), {
    invalidates: [usersKey()],
    toastErrors: false,
  });
  return (
    <>
      <SetRoleDialog {...dialogProps("role")} key={`role:${user.id}`} roles={roles} />
      <SetPasswordDialog {...dialogProps("password")} key={`password:${user.id}`} />
      <BanDialog {...dialogProps("ban")} key={`ban:${user.id}`} />
      <ConfirmDialog
        confirm={text.revokeConfirm}
        description={text.revokeDescription}
        onConfirm={() => revoke.mutateAsync()}
        onConfirmed={() => toast.success(format(text.revoked, { name }))}
        onOpenChange={dialogProps("revoke").onOpenChange}
        open={dialog === "revoke"}
        title={format(text.revokeTitle, { name })}
      />
      <ConfirmDialog
        confirm={text.removeConfirm}
        description={text.removeDescription}
        onConfirm={() => remove.mutateAsync()}
        onConfirmed={() => toast.success(format(text.removed, { name }))}
        onOpenChange={dialogProps("remove").onOpenChange}
        open={dialog === "remove"}
        title={format(text.removeTitle, { name })}
      />
    </>
  );
}

function UserRow({
  client,
  user,
  self,
  options,
  onDialog,
}: {
  client: AdminClient;
  user: AdminUser;
  self: boolean;
  options: AdminOptions;
  onDialog: (dialog: RowDialog) => void;
}) {
  const text = useAdminText();
  const roleName = useRoleName();
  const navigate = useNavigate();
  const name = user.name || user.email;
  const unban = useAuthMutation(() => client.admin.unbanUser({ userId: user.id }), {
    invalidates: [usersKey()],
    successMessage: format(text.unbanned, { name }),
  });
  const impersonate = useAuthMutation(() => client.admin.impersonateUser({ userId: user.id }), {
    onSuccess: () => navigate({ href: options.impersonateRedirect ?? "/" }),
  });
  const banExpires = user.banExpires ? new Date(user.banExpires) : null;
  return (
    <TableRow>
      <TableCell>
        <span className="flex items-center gap-3">
          <UserAvatar size="sm" user={user} />
          <span className="grid min-w-0">
            <span className="flex items-center gap-2 truncate font-medium">
              {user.name}
              {self && <Badge variant="secondary">{text.you}</Badge>}
            </span>
            <span className="truncate text-xs text-muted-foreground">{user.email}</span>
          </span>
        </span>
      </TableCell>
      <TableCell>{roleName(user.role)}</TableCell>
      <TableCell>
        {user.banned ? (
          <Badge title={user.banReason ?? undefined} variant="destructive">
            {banExpires
              ? format(text.bannedUntil, { date: dateFormat.format(banExpires) })
              : text.banned}
          </Badge>
        ) : (
          <span className="text-muted-foreground">{text.active}</span>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {dateFormat.format(new Date(user.createdAt))}
      </TableCell>
      <TableCell className="text-end">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button aria-label={format(text.actions, { name })} size="icon-sm" variant="ghost" />
            }
          >
            <EllipsisIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-44">
            <DropdownMenuItem onClick={() => onDialog("role")}>
              <ShieldIcon aria-hidden="true" />
              {text.setRole}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDialog("password")}>
              <KeyRoundIcon aria-hidden="true" />
              {text.setPassword}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDialog("revoke")}>
              <LogOutIcon aria-hidden="true" />
              {text.revokeSessions}
            </DropdownMenuItem>
            {!self && (
              <DropdownMenuItem
                disabled={impersonate.isPending}
                onClick={() => impersonate.mutate()}
              >
                <VenetianMaskIcon aria-hidden="true" />
                {text.impersonate}
              </DropdownMenuItem>
            )}
            {!self && <DropdownMenuSeparator />}
            {!self &&
              (user.banned ? (
                <DropdownMenuItem onClick={() => unban.mutate()}>
                  <UserCheckIcon aria-hidden="true" />
                  {text.unban}
                </DropdownMenuItem>
              ) : (
                <DropdownMenuItem onClick={() => onDialog("ban")} variant="destructive">
                  <BanIcon aria-hidden="true" />
                  {text.ban}
                </DropdownMenuItem>
              ))}
            {!self && (
              <DropdownMenuItem onClick={() => onDialog("remove")} variant="destructive">
                <Trash2Icon aria-hidden="true" />
                {text.remove}
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

/** Waits for typing to pause before searching. */
function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = React.useState(value);
  React.useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);
  return debounced;
}

/**
 * Every user, a page at a time, newest first, searched by email or name. Each row's menu
 * changes the role, sets a password, signs them out everywhere, signs in as them, bans or lifts
 * a ban, and deletes them. Admins can't ban, delete or impersonate themselves.
 */
export function AdminUsersCard({
  client,
  options = {},
}: {
  client: AdminClient;
  options?: AdminOptions;
}) {
  const text = useAdminText();
  const session = useSession();
  const roles = options.roles ?? DEFAULT_ROLES;
  const pageSize = options.pageSize ?? 10;
  const [typed, setTyped] = React.useState("");
  const [field, setField] = React.useState<"email" | "name">("email");
  const [wanted, setPage] = React.useState(0);
  // Kept after its dialog closes, so the dialog can animate out with its text.
  const [target, setTarget] = React.useState<AdminUser | null>(null);
  const [dialog, setDialog] = React.useState<RowDialog | null>(null);
  const search = useDebounced(typed.trim(), 300);
  const users = useQuery(adminUsersQueryOptions(client, { search, field, page: wanted, pageSize }));
  const pages = Math.max(1, Math.ceil((users.data?.total ?? 0) / pageSize));
  const page = Math.min(wanted, pages - 1);
  return (
    <SettingsCard
      action={<CreateUserDialog client={client} roles={roles} />}
      description={text.description}
      title={text.title}
    >
      <div className="flex flex-col gap-4">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon
              aria-hidden="true"
              className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              aria-label={text.search}
              className="ps-8"
              onChange={(event) => {
                setTyped(event.target.value);
                setPage(0);
              }}
              placeholder={text.search}
              type="search"
              value={typed}
            />
          </div>
          <Select
            items={[
              { value: "email", label: text.byEmail },
              { value: "name", label: text.byName },
            ]}
            onValueChange={(value) => {
              if (value !== "email" && value !== "name") return;
              setField(value);
              setPage(0);
            }}
            value={field}
          >
            <SelectTrigger aria-label={text.searchBy} className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="email">{text.byEmail}</SelectItem>
              <SelectItem value="name">{text.byName}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {users.isPending ? (
          <Skeleton className="h-40" />
        ) : (
          <Table aria-label={text.title} aria-busy={users.isFetching || undefined}>
            <TableHeader>
              <TableRow>
                <TableHead>{text.user}</TableHead>
                <TableHead>{text.role}</TableHead>
                <TableHead>{text.status}</TableHead>
                <TableHead>{text.joined}</TableHead>
                <TableHead>
                  <span className="sr-only">{format(text.actions, { name: "" }).trim()}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.data?.users.length ? (
                users.data.users.map((user) => (
                  <UserRow
                    client={client}
                    key={user.id}
                    onDialog={(which) => {
                      setTarget(user);
                      setDialog(which);
                    }}
                    options={options}
                    self={user.id === session.data?.user.id}
                    user={user}
                  />
                ))
              ) : (
                <TableRow>
                  <TableCell className="text-center text-muted-foreground" colSpan={5}>
                    {text.empty}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
        {target && (
          <UserDialogs
            client={client}
            dialog={dialog}
            onDialog={setDialog}
            roles={roles}
            user={target}
          />
        )}
        {pages > 1 && (
          <nav aria-label={text.pages} className="flex items-center justify-end gap-2">
            <span className="text-sm text-muted-foreground">
              {format(text.page, { page: page + 1, pages })}
            </span>
            <Button
              aria-label={text.previous}
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
              size="icon-sm"
              variant="outline"
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>
            <Button
              aria-label={text.next}
              disabled={page + 1 >= pages}
              onClick={() => setPage(page + 1)}
              size="icon-sm"
              variant="outline"
            >
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </nav>
        )}
      </div>
    </SettingsCard>
  );
}
