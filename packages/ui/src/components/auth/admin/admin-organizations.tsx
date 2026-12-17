import {
  keepPreviousData,
  type QueryClient,
  queryOptions,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EllipsisIcon,
  PencilIcon,
  SearchIcon,
  ShieldAlertIcon,
  Trash2Icon,
} from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/registry/ui-sdk/components/ui/dropdown-menu";
import { Input } from "@/registry/ui-sdk/components/ui/input";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/ui-sdk/components/ui/table";

import type {
  AdminOrganization,
  AdminOrganizationClient,
} from "@/registry/ui-sdk/components/auth/admin/admin-organizations-client";
import { ConfirmDialog, FormDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { OrganizationLogo } from "@/registry/ui-sdk/components/auth/organization/organization-shared";
import { sanitizeSlug, SLUG } from "@/registry/ui-sdk/components/auth/organization/slug";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { isAuthError, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export const adminOrganizationsText = {
  section: "Organizations",
  title: "Organizations",
  description: "Every organization, whether you're in it or not: create, rename and delete them.",
  search: "Search organizations",
  organization: "Organization",
  members: "Members",
  created: "Created",
  actions: "Actions for {name}",
  empty: "No organizations match.",
  accessDenied: "Access denied",
  accessDeniedDescription: "You do not have permission to manage organizations.",
  loadError: "Couldn't load organizations.",
  retry: "Retry",
  page: "Page {page} of {pages}",
  previous: "Previous page",
  next: "Next page",
  pages: "Organizations pages",
  create: "Create organization",
  createTitle: "Create an organization",
  createDescription: "Its owner manages it from there; you aren't added to it.",
  createSubmit: "Create organization",
  createdToast: "Created {name}, owned by {email}.",
  name: "Name",
  slug: "URL slug",
  slugDescription: "Lowercase letters, numbers and dashes.",
  slugRequired: "Enter a slug.",
  slugInvalid: "Use lowercase letters, numbers and dashes.",
  nameRequired: "Enter a name.",
  logo: "Logo URL",
  logoDescription: "Optional: an image link.",
  logoKeep: "Leave it empty to keep the current logo.",
  logoInvalid: "Enter a full http:// or https:// link.",
  removeLogo: "Remove the logo",
  owner: "Owner's email",
  ownerDescription: "They must have an account already.",
  edit: "Edit",
  editTitle: "Edit {name}",
  saved: "Saved {name}.",
  delete: "Delete",
  deleteTitle: "Delete {name}?",
  deleteDescription:
    "{name}, its members, invitations and teams are deleted for everyone. This can't be undone.",
  deleteLabel: "Type {name} to confirm",
  deleted: "Deleted {name}.",
};

function useText() {
  return useLocalization("adminOrganizations", adminOrganizationsText);
}

const organizationsKey = () => [...authKeys.all, "admin-organizations"] as const;

type Query = { search: string; page: number; pageSize: number };

export const adminOrganizationsQueryOptions = (client: AdminOrganizationClient, query: Query) =>
  queryOptions({
    queryKey: [...organizationsKey(), query],
    queryFn: () =>
      unwrap(
        client.adminOrganization.list({
          query: {
            searchValue: query.search || undefined,
            limit: query.pageSize,
            offset: query.page * query.pageSize,
          },
        }),
      ),
    placeholderData: keepPreviousData,
  });

const isRefusal = (error: unknown) => isAuthError(error) && error.status === 403;

/** The app's retry setting (TanStack Query's default: 3), but never retrying a 403. */
function retryUnlessRefused(queryClient: QueryClient) {
  const retry = queryClient.getDefaultOptions().queries?.retry ?? 3;
  return (failures: number, error: Error) => {
    if (isRefusal(error)) return false;
    if (typeof retry === "function") return retry(failures, error);
    return typeof retry === "number" ? failures < retry : retry;
  };
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function useSlugValidator() {
  const text = useText();
  return (slug: string) =>
    !slug.trim() ? text.slugRequired : SLUG.test(slug.trim()) ? undefined : text.slugInvalid;
}

/** Empty, or a full http(s) link: the server refuses other schemes too. */
function useLogoValidator() {
  const text = useText();
  return (logo: string) => {
    const value = logo.trim();
    if (!value) return undefined;
    try {
      return ["https:", "http:"].includes(new URL(value).protocol) ? undefined : text.logoInvalid;
    } catch {
      return text.logoInvalid;
    }
  };
}

function CreateDialog({ client }: { client: AdminOrganizationClient }) {
  const text = useText();
  const check = useAuthValidators();
  const checkSlug = useSlugValidator();
  const checkLogo = useLogoValidator();
  const [open, setOpen] = React.useState(false);
  const submitError = useSubmitError({
    OWNER_NOT_FOUND: "ownerEmail",
    ORGANIZATION_ALREADY_EXISTS: "adminOrgSlug",
    ORGANIZATION_SLUG_ALREADY_TAKEN: "adminOrgSlug",
    YOU_HAVE_REACHED_THE_MAXIMUM_NUMBER_OF_ORGANIZATIONS: "ownerEmail",
  });
  const create = useAuthMutation(
    (_client, value: { name: string; slug: string; logo: string; ownerEmail: string }) =>
      client.adminOrganization.create({ ...value, logo: value.logo || undefined }),
    {
      invalidates: [organizationsKey()],
      toastErrors: false,
      onSuccess: (_data, value) => {
        setOpen(false);
        toast.success(format(text.createdToast, { name: value.name, email: value.ownerEmail }));
      },
    },
  );
  const defaults = { adminOrgName: "", adminOrgSlug: "", adminOrgLogo: "", ownerEmail: "" };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          adminOrgName: value.adminOrgName.trim() ? undefined : text.nameRequired,
          adminOrgSlug: checkSlug(value.adminOrgSlug),
          adminOrgLogo: checkLogo(value.adminOrgLogo),
          ownerEmail: check.email(value.ownerEmail),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await create.mutateAsync({
            name: value.adminOrgName.trim(),
            slug: value.adminOrgSlug.trim(),
            logo: value.adminOrgLogo.trim(),
            ownerEmail: value.ownerEmail.trim(),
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
        trigger={<Button variant="outline">{text.create}</Button>}
      >
        <form.FormWrapper>
          <div className="grid gap-4">
            <form.AppField
              listeners={{
                onChange: ({ value, fieldApi }) => {
                  // Follows the name until the slug is typed into.
                  if (!fieldApi.form.getFieldMeta("adminOrgSlug")?.isDirty) {
                    fieldApi.form.setFieldValue("adminOrgSlug", sanitizeSlug(value), {
                      dontUpdateMeta: true,
                    });
                  }
                },
              }}
              name="adminOrgName"
            >
              {(field) => <field.TextField autoComplete="off" label={text.name} />}
            </form.AppField>
            <form.AppField name="adminOrgSlug">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  description={text.slugDescription}
                  label={text.slug}
                  spellCheck={false}
                />
              )}
            </form.AppField>
            <form.AppField name="adminOrgLogo">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  description={text.logoDescription}
                  label={text.logo}
                  type="url"
                />
              )}
            </form.AppField>
            <form.AppField name="ownerEmail">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  description={text.ownerDescription}
                  label={text.owner}
                  type="email"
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

function EditDialog({
  client,
  organization,
  open,
  onOpenChange,
}: {
  client: AdminOrganizationClient;
  organization: AdminOrganization;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const text = useText();
  const { common } = useLocalization();
  const checkSlug = useSlugValidator();
  const checkLogo = useLogoValidator();
  const submitError = useSubmitError({ ORGANIZATION_SLUG_ALREADY_TAKEN: "editOrgSlug" });
  const update = useAuthMutation(
    (_client, data: { name: string; slug: string; logo?: string | null }) =>
      client.adminOrganization.update({ organizationId: organization.id, data }),
    {
      invalidates: [organizationsKey()],
      toastErrors: false,
      onSuccess: (_data, data) => {
        onOpenChange(false);
        toast.success(format(text.saved, { name: data.name }));
      },
    },
  );
  const defaults = {
    editOrgName: organization.name,
    editOrgSlug: organization.slug,
    editOrgLogo: "",
    removeLogo: false,
  };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          editOrgName: value.editOrgName.trim() ? undefined : text.nameRequired,
          editOrgSlug: checkSlug(value.editOrgSlug),
          editOrgLogo: checkLogo(value.editOrgLogo),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await update.mutateAsync({
            name: value.editOrgName.trim(),
            slug: value.editOrgSlug.trim(),
            // Empty keeps the logo; it's often an uploaded image, too long to show as a URL.
            ...(value.removeLogo
              ? { logo: null }
              : value.editOrgLogo.trim()
                ? { logo: value.editOrgLogo.trim() }
                : {}),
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
        onOpenChange={(next) => {
          onOpenChange(next);
          if (next) form.reset(defaults);
        }}
        open={open}
        submit={<form.SubmitButton>{common.save}</form.SubmitButton>}
        title={format(text.editTitle, { name: organization.name })}
      >
        <form.FormWrapper>
          <div className="grid gap-4">
            <form.AppField name="editOrgName">
              {(field) => <field.TextField autoComplete="off" label={text.name} />}
            </form.AppField>
            <form.AppField name="editOrgSlug">
              {(field) => (
                <field.TextField
                  autoComplete="off"
                  description={text.slugDescription}
                  label={text.slug}
                  spellCheck={false}
                />
              )}
            </form.AppField>
            <div className="flex items-start gap-3">
              <OrganizationLogo className="mt-6 size-10" organization={organization} />
              <form.AppField name="editOrgLogo">
                {(field) => (
                  <field.TextField
                    autoComplete="off"
                    classNames={{ base: "flex-1" }}
                    description={organization.logo ? text.logoKeep : text.logoDescription}
                    label={text.logo}
                    type="url"
                  />
                )}
              </form.AppField>
            </div>
            {organization.logo && (
              <form.AppField name="removeLogo">
                {(field) => <field.CheckboxField label={text.removeLogo} />}
              </form.AppField>
            )}
          </div>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

type RowDialog = "edit" | "delete";

/** The row's dialogs, rendered once outside the table: ui-sdk dialogs render where they're placed. */
function OrganizationDialogs({
  client,
  organization,
  dialog,
  onDialog,
}: {
  client: AdminOrganizationClient;
  organization: AdminOrganization;
  dialog: RowDialog | null;
  onDialog: (dialog: RowDialog | null) => void;
}) {
  const text = useText();
  const [typed, setTyped] = React.useState("");
  const remove = useAuthMutation(
    () => client.adminOrganization.delete({ organizationId: organization.id }),
    { invalidates: [organizationsKey()], toastErrors: false },
  );
  const { name } = organization;
  return (
    <>
      <EditDialog
        client={client}
        key={organization.id}
        onOpenChange={(open) => onDialog(open ? "edit" : null)}
        open={dialog === "edit"}
        organization={organization}
      />
      <ConfirmDialog
        confirm={text.delete}
        description={format(text.deleteDescription, { name })}
        onConfirm={() => remove.mutateAsync()}
        onConfirmed={() => toast.success(format(text.deleted, { name }))}
        onOpenChange={(open) => {
          setTyped("");
          onDialog(open ? "delete" : null);
        }}
        open={dialog === "delete"}
        ready={typed === name}
        title={format(text.deleteTitle, { name })}
      >
        <label className="grid gap-1.5 text-sm">
          {format(text.deleteLabel, { name })}
          <Input
            autoComplete="off"
            onChange={(event) => setTyped(event.target.value)}
            spellCheck={false}
            value={typed}
          />
        </label>
      </ConfirmDialog>
    </>
  );
}

function OrganizationRow({
  organization,
  onDialog,
}: {
  organization: AdminOrganization;
  onDialog: (dialog: RowDialog) => void;
}) {
  const text = useText();
  return (
    <TableRow>
      <TableCell>
        <span className="flex items-center gap-3">
          <OrganizationLogo organization={organization} size="sm" />
          <span className="grid min-w-0">
            <span className="truncate font-medium">{organization.name}</span>
            <span className="truncate text-xs text-muted-foreground">{organization.slug}</span>
          </span>
        </span>
      </TableCell>
      <TableCell>{organization.memberCount}</TableCell>
      <TableCell className="text-muted-foreground">
        {dateFormat.format(new Date(organization.createdAt))}
      </TableCell>
      <TableCell className="text-end">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                aria-label={format(text.actions, { name: organization.name })}
                size="icon-sm"
                variant="ghost"
              />
            }
          >
            <EllipsisIcon aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-auto min-w-36">
            <DropdownMenuItem onClick={() => onDialog("edit")}>
              <PencilIcon aria-hidden="true" />
              {text.edit}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onDialog("delete")} variant="destructive">
              <Trash2Icon aria-hidden="true" />
              {text.delete}
            </DropdownMenuItem>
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
 * Every organization, a page at a time, newest first, searched by name, with how many members
 * each has. Admins create one for an owner by email, without joining it, and rename, re-slug,
 * change the logo of, or delete any of them, typing its name to confirm.
 */
export function AdminOrganizationsCard({
  client,
  pageSize = 10,
}: {
  client: AdminOrganizationClient;
  pageSize?: number;
}) {
  const text = useText();
  const [typed, setTyped] = React.useState("");
  const [wanted, setPage] = React.useState(0);
  const [target, setTarget] = React.useState<AdminOrganization | null>(null);
  const [dialog, setDialog] = React.useState<RowDialog | null>(null);
  const search = useDebounced(typed.trim(), 300);
  const queryClient = useQueryClient();
  const organizations = useQuery({
    ...adminOrganizationsQueryOptions(client, { search, page: wanted, pageSize }),
    retry: retryUnlessRefused(queryClient),
  });
  const pages = Math.max(1, Math.ceil((organizations.data?.total ?? 0) / pageSize));
  const page = Math.min(wanted, pages - 1);
  return (
    <SettingsCard
      action={<CreateDialog client={client} />}
      description={text.description}
      title={text.title}
    >
      <div className="flex flex-col gap-4">
        <div className="relative">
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
        {organizations.isPending ? (
          <Skeleton className="h-40" />
        ) : isRefusal(organizations.error) ? (
          // The server's admin check refused: retrying won't help.
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
            <ShieldAlertIcon aria-hidden="true" className="size-8 text-muted-foreground" />
            <div className="flex flex-col gap-1">
              <h2 className="font-medium">{text.accessDenied}</h2>
              <p className="text-sm text-muted-foreground">{text.accessDeniedDescription}</p>
            </div>
          </div>
        ) : organizations.isError && !organizations.data ? (
          // Not "No organizations match": a failed load isn't an empty list.
          <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm text-muted-foreground">{text.loadError}</p>
            <Button onClick={() => void organizations.refetch()} size="sm" variant="outline">
              {text.retry}
            </Button>
          </div>
        ) : (
          <Table aria-busy={organizations.isFetching || undefined} aria-label={text.title}>
            <TableHeader>
              <TableRow>
                <TableHead>{text.organization}</TableHead>
                <TableHead>{text.members}</TableHead>
                <TableHead>{text.created}</TableHead>
                <TableHead>
                  <span className="sr-only">{format(text.actions, { name: "" }).trim()}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {organizations.data?.organizations.length ? (
                organizations.data.organizations.map((organization) => (
                  <OrganizationRow
                    key={organization.id}
                    onDialog={(which) => {
                      setTarget(organization);
                      setDialog(which);
                    }}
                    organization={organization}
                  />
                ))
              ) : (
                <TableRow>
                  <TableCell className="text-center text-muted-foreground" colSpan={4}>
                    {text.empty}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        )}
        {target && (
          <OrganizationDialogs
            client={client}
            dialog={dialog}
            onDialog={setDialog}
            organization={target}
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

function SectionLabel() {
  return useText().section;
}

/**
 * Every organization, for admins, on an Organizations page of the admin plugin's Admin tab,
 * next to Users. Needs the `adminOrganization()` server plugin, and `adminOrganizationClient()`
 * on the client, with `adminPlugin` and the organization plugin.
 */
export function adminOrganizationPlugin(
  client: AdminOrganizationClient,
  options: { pageSize?: number } = {},
) {
  return defineAuthPlugin({
    id: "admin-organization",
    adminSections: [
      {
        id: "organizations",
        label: <SectionLabel />,
        component: () => <AdminOrganizationsCard client={client} pageSize={options.pageSize} />,
      },
    ],
  });
}
