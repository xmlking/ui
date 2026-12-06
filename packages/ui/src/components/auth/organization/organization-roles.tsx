import { useQuery } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import { ShieldIcon } from "lucide-react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Checkbox } from "@/registry/ui-sdk/components/ui/checkbox";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type {
  FullOrganization,
  OrganizationRole,
  OrganizationRolesClient,
  Permissions,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import {
  organizationKeys,
  useActiveOrganizationId,
  useCan,
} from "@/registry/ui-sdk/components/auth/organization/organization-queries";
import {
  BUILT_IN_ROLES,
  useRoleName,
} from "@/registry/ui-sdk/components/auth/organization/organization-shared";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/** better-auth's default statements: each resource and the actions on it. */
export const defaultStatements: Permissions = {
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  team: ["create", "update", "delete"],
  ac: ["create", "read", "update", "delete"],
};

export const rolesText = {
  title: "Roles",
  description: "What each role can do. Owner, admin and member come with better-auth.",
  builtIn: "Built in",
  custom: "Custom",
  newRole: "New role",
  newRolePlaceholder: "billing",
  roleRequired: "Name the role.",
  roleInvalid: "Use lowercase letters, numbers, dashes and underscores.",
  permissionRequired: "Choose at least one permission.",
  permissions: "Permissions",
  permission: "{resource}: {action}",
  create: "Create role",
  created: "Created the {role} role.",
  delete: "Delete",
  deleteRole: "Delete the {role} role",
  deleted: "Deleted the {role} role.",
  grants: "{count} permissions",
  grantsOne: "1 permission",
};

const useRolesText = () => useLocalization("roles", rolesText);

/** The roles members can have: the built-in ones, then the organization's custom ones. */
export function useRoleNames(client: OrganizationRolesClient | undefined) {
  const organizationId = useActiveOrganizationId();
  const roles = useQuery({
    queryKey: organizationKeys.roles(organizationId),
    queryFn: () =>
      unwrap(client!.organization.listRoles({ query: { organizationId: organizationId! } })),
    enabled: Boolean(client && organizationId),
  });
  return [...BUILT_IN_ROLES, ...(roles.data?.map((role) => role.role) ?? [])];
}

const ROLE_NAME = /^[a-z0-9_-]+$/;
// Not a dot: TanStack Form reads one as a nested path.
const permissionField = (resource: string, action: string) => `${resource}__${action}`;

function RoleRow({ client, role }: { client: OrganizationRolesClient; role: OrganizationRole }) {
  const text = useRolesText();
  const can = useCan(client);
  const count = Object.values(role.permission).flat().length;
  const remove = useAuthMutation(
    () =>
      client.organization.deleteRole({
        roleName: role.role,
        organizationId: role.organizationId,
      }),
    { successMessage: format(text.deleted, { role: role.role }) },
  );
  return (
    <li className="flex items-center gap-3 py-3">
      <ShieldIcon aria-hidden="true" className="size-4 text-muted-foreground" />
      <span className="grid flex-1 leading-tight">
        <span className="font-medium">{role.role}</span>
        <span className="text-xs text-muted-foreground">
          {count === 1 ? text.grantsOne : format(text.grants, { count })}
        </span>
      </span>
      <Badge variant="outline">{text.custom}</Badge>
      {can({ ac: ["delete"] }) && (
        <Button
          aria-busy={remove.isPending || undefined}
          aria-label={format(text.deleteRole, { role: role.role })}
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
          size="sm"
          variant="ghost"
        >
          {remove.isPending && <Spinner data-icon="inline-start" />}
          {text.delete}
        </Button>
      )}
    </li>
  );
}

/**
 * The organization's roles: the built-in ones, and custom ones made from the statements'
 * permissions, for better-auth's dynamic access control.
 */
export function RolesCard({
  client,
  organization,
  statements = defaultStatements,
}: {
  client: OrganizationRolesClient;
  organization: FullOrganization;
  /** Your access control's statements, when they aren't better-auth's defaults. */
  statements?: Permissions;
}) {
  const text = useRolesText();
  const roleName = useRoleName();
  const can = useCan(client);
  const submitError = useSubmitError({ ROLE_NAME_IS_ALREADY_TAKEN: "roleName" });
  const roles = useQuery({
    queryKey: organizationKeys.roles(organization.id),
    queryFn: () =>
      unwrap(client.organization.listRoles({ query: { organizationId: organization.id } })),
  });
  const create = useAuthMutation(
    (_client, value: { role: string; permission: Permissions }) =>
      client.organization.createRole({ ...value, organizationId: organization.id }),
    {
      toastErrors: false,
      onSuccess: (_data, value) => toast.success(format(text.created, { role: value.role })),
    },
  );
  const checks = Object.entries(statements).flatMap(([resource, actions]) =>
    actions.map((action) => permissionField(resource, action)),
  );
  const form = useAuthForm({
    defaultValues: {
      roleName: "",
      ...Object.fromEntries(checks.map((name) => [name, false])),
    } as Record<string, string | boolean>,
    validators: {
      onSubmit: ({ value }) => {
        const name = String(value.roleName ?? "").trim();
        const picked = checks.some((check) => value[check] === true);
        return (
          fieldErrors({
            roleName: !name
              ? text.roleRequired
              : ROLE_NAME.test(name)
                ? undefined
                : text.roleInvalid,
          }) ?? (picked ? undefined : { form: text.permissionRequired, fields: {} })
        );
      },
      onSubmitAsync: async ({ value }) => {
        const permission = Object.fromEntries(
          Object.entries(statements)
            .map(([resource, actions]) => [
              resource,
              actions.filter((action) => value[permissionField(resource, action)] === true),
            ])
            .filter(([, actions]) => actions.length > 0),
        ) as Permissions;
        try {
          await create.mutateAsync({ role: String(value.roleName).trim(), permission });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ formApi }) => formApi.reset(),
  });
  const canCreate = can({ ac: ["create"] });

  return (
    <form.AppForm>
      <SettingsCard
        action={canCreate && <form.SubmitButton>{text.create}</form.SubmitButton>}
        description={text.description}
        title={text.title}
      >
        <div className="flex flex-col gap-6">
          <ul aria-label={text.title} className="divide-y">
            {BUILT_IN_ROLES.map((role) => (
              <li className="flex items-center gap-3 py-3" key={role}>
                <ShieldIcon aria-hidden="true" className="size-4 text-muted-foreground" />
                <span className="flex-1 font-medium">{roleName(role)}</span>
                <Badge variant="secondary">{text.builtIn}</Badge>
              </li>
            ))}
            {roles.isPending ? (
              <li className="py-3">
                <Skeleton className="h-8" />
              </li>
            ) : (
              roles.data?.map((role) => <RoleRow client={client} key={role.id} role={role} />)
            )}
          </ul>
          {canCreate && (
            <form.FormWrapper>
              <form.AppField name="roleName">
                {(field) => (
                  <field.TextField
                    autoComplete="off"
                    label={text.newRole}
                    placeholder={text.newRolePlaceholder}
                    spellCheck={false}
                  />
                )}
              </form.AppField>
              <fieldset className="grid gap-3">
                <legend className="mb-2 text-sm font-medium">{text.permissions}</legend>
                {Object.entries(statements).map(([resource, actions]) => (
                  <div className="grid gap-2 sm:grid-cols-[8rem_1fr]" key={resource}>
                    <span className="text-sm text-muted-foreground">{resource}</span>
                    <div className="flex flex-wrap gap-x-4 gap-y-2">
                      {actions.map((action) => (
                        <form.AppField key={action} name={permissionField(resource, action)}>
                          {(field) => (
                            <label className="flex items-center gap-2 text-sm">
                              <Checkbox
                                aria-label={format(text.permission, { resource, action })}
                                checked={field.state.value === true}
                                onCheckedChange={(checked) => field.handleChange(checked === true)}
                              />
                              {action}
                            </label>
                          )}
                        </form.AppField>
                      ))}
                    </div>
                  </div>
                ))}
              </fieldset>
              <form.FormError />
            </form.FormWrapper>
          )}
        </div>
      </SettingsCard>
    </form.AppForm>
  );
}
