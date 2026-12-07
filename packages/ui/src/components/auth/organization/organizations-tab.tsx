import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button, buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import { FormDialog, useParamDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type {
  Organization,
  OrganizationClient,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import {
  useActiveOrganizationId,
  useOrganizations,
  useReceivedInvitations,
} from "@/registry/ui-sdk/components/auth/organization/organization-queries";
import {
  OrganizationLogo,
  useOrganizationText,
  useRoleName,
} from "@/registry/ui-sdk/components/auth/organization/organization-shared";
import { sanitizeSlug, SLUG } from "@/registry/ui-sdk/components/auth/organization/slug";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import { absoluteURL, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const ORGANIZATION_TAB = "organization";
export const ORGANIZATIONS_TAB = "organizations";

/** The slug field's checks: the format, then whether it's free, as it's typed. */
export function useSlugCheck(client: OrganizationClient) {
  const text = useOrganizationText();
  return {
    validate: (slug: string) =>
      !slug.trim() ? text.slugRequired : SLUG.test(slug.trim()) ? undefined : text.slugInvalid,
    available: async (slug: string, current?: string) => {
      if (!SLUG.test(slug) || slug === current) return undefined;
      const { error } = await client.organization.checkSlug({ slug });
      return error ? text.slugTaken : undefined;
    },
  };
}

/**
 * Creates an organization, in a dialog, and makes it the active one. The slug follows the
 * name, sanitized, until the user edits it, and is checked as it's typed. It opens by itself
 * on `?create`, which the user menu's "Create an organization" links to.
 */
export function CreateOrganizationDialog({ client }: { client: OrganizationClient }) {
  const text = useOrganizationText();
  const { open, setOpen } = useParamDialog("create");
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const slug = useSlugCheck(client);
  const submitError = useSubmitError({
    ORGANIZATION_SLUG_ALREADY_TAKEN: "slug",
    ORGANIZATION_ALREADY_EXISTS: "slug",
  });

  const create = useAuthMutation(
    (_client, value: { orgName: string; slug: string }) =>
      client.organization.create({ name: value.orgName, slug: value.slug }),
    {
      toastErrors: false,
      onSuccess: async (_data, value) => {
        setOpen(false);
        toast.success(format(text.created, { name: value.orgName }));
        await navigate({ href: paths.settingsTab(ORGANIZATION_TAB) });
      },
    },
  );

  const form = useAuthForm({
    defaultValues: { orgName: "", slug: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          orgName: value.orgName.trim() ? undefined : text.nameRequired,
          slug: slug.validate(value.slug),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await create.mutateAsync({ orgName: value.orgName.trim(), slug: value.slug.trim() });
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
        description={text.createDescription}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) form.reset();
        }}
        open={open}
        submit={<form.SubmitButton>{text.createSubmit}</form.SubmitButton>}
        title={text.createTitle}
        trigger={<Button>{text.create}</Button>}
      >
        <form.FormWrapper>
          <form.AppField
            listeners={{
              onChange: ({ value, fieldApi }) => {
                // Follows the name until the slug is typed into.
                if (!fieldApi.form.getFieldMeta("slug")?.isDirty) {
                  fieldApi.form.setFieldValue("slug", sanitizeSlug(value), {
                    dontUpdateMeta: true,
                  });
                }
              },
            }}
            name="orgName"
          >
            {(field) => (
              <field.TextField
                autoComplete="organization"
                label={text.name}
                placeholder={text.namePlaceholder}
              />
            )}
          </form.AppField>
          <form.AppField
            name="slug"
            validators={{
              onChangeAsyncDebounceMs: 400,
              onChangeAsync: ({ value }) => slug.available(value.trim()),
            }}
          >
            {(field) => (
              <field.TextField
                autoComplete="off"
                description={text.slugDescription}
                label={text.slug}
                spellCheck={false}
              />
            )}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

function OrganizationRow({
  client,
  organization,
  active,
}: {
  client: OrganizationClient;
  organization: Organization;
  active: boolean;
}) {
  const text = useOrganizationText();
  const paths = useAuthPaths();
  const use = useAuthMutation(
    () => client.organization.setActive({ organizationId: organization.id }),
    { successMessage: format(text.switched, { name: organization.name }) },
  );
  return (
    <li className="flex items-center gap-3 py-3">
      <OrganizationLogo organization={organization} />
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate font-medium">{organization.name}</span>
        <span className="truncate text-xs text-muted-foreground">{organization.slug}</span>
      </span>
      {active ? (
        <>
          <Badge variant="secondary">{text.active}</Badge>
          <RouterLink
            className={buttonVariants({ size: "sm", variant: "outline" })}
            href={paths.settingsTab(ORGANIZATION_TAB)}
          >
            {text.settings}
          </RouterLink>
        </>
      ) : (
        <Button
          aria-busy={use.isPending || undefined}
          aria-label={format(text.useOrganization, { name: organization.name })}
          disabled={use.isPending}
          onClick={() => use.mutate()}
          size="sm"
          variant="outline"
        >
          {use.isPending && <Spinner data-icon="inline-start" />}
          {text.use}
        </Button>
      )}
    </li>
  );
}

/** The organizations the user belongs to, with the active one marked, to switch between. */
export function OrganizationsCard({
  client,
  canCreate = true,
}: {
  client: OrganizationClient;
  /** Shows Create organization, for servers that let this user create one. */
  canCreate?: boolean;
}) {
  const text = useOrganizationText();
  const organizations = useOrganizations(client);
  const activeId = useActiveOrganizationId();
  return (
    <SettingsCard
      action={canCreate && <CreateOrganizationDialog client={client} />}
      description={text.listDescription}
      title={text.listTitle}
    >
      {organizations.isPending ? (
        <Skeleton className="h-16" />
      ) : organizations.data?.length ? (
        <ul aria-label={text.listTitle} className="divide-y">
          {organizations.data.map((organization) => (
            <OrganizationRow
              active={organization.id === activeId}
              client={client}
              key={organization.id}
              organization={organization}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {canCreate ? text.listEmpty : text.listEmptyNoCreate}
        </p>
      )}
    </SettingsCard>
  );
}

function ReceivedInvitationRow({
  client,
  invitation,
}: {
  client: OrganizationClient;
  invitation: { id: string; organizationId: string; organizationName: string; role: string };
}) {
  const text = useOrganizationText();
  const roleName = useRoleName();
  const name = invitation.organizationName;
  const accept = useAuthMutation(
    async () => {
      const accepted = await client.organization.acceptInvitation({ invitationId: invitation.id });
      if (accepted.error) return accepted;
      return client.organization.setActive({ organizationId: invitation.organizationId });
    },
    { successMessage: format(text.joined, { name }) },
  );
  const decline = useAuthMutation(
    () => client.organization.rejectInvitation({ invitationId: invitation.id }),
    { successMessage: text.declined },
  );
  const busy = accept.isPending || decline.isPending;
  return (
    <li className="flex flex-wrap items-center gap-3 py-3">
      <OrganizationLogo organization={{ name, logo: null }} />
      <span className="grid min-w-0 flex-1 leading-tight">
        <span className="truncate font-medium">{name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {format(text.invitedAs, { role: roleName(invitation.role) })}
        </span>
      </span>
      <Button
        aria-label={format(text.declineInvitation, { name })}
        disabled={busy}
        onClick={() => decline.mutate()}
        size="sm"
        variant="ghost"
      >
        {decline.isPending && <Spinner data-icon="inline-start" />}
        {text.decline}
      </Button>
      <Button
        aria-label={format(text.acceptInvitation, { name })}
        disabled={busy}
        onClick={() => accept.mutate()}
        size="sm"
      >
        {accept.isPending && <Spinner data-icon="inline-start" />}
        {text.accept}
      </Button>
    </li>
  );
}

/** Invitations the signed-in user has received, to accept or decline. Hidden with none. */
function VerifyToSeeInvitations({ email }: { email: string }) {
  const text = useOrganizationText();
  const paths = useAuthPaths();
  const send = useAuthMutation(
    (client) =>
      client.sendVerificationEmail({
        email,
        callbackURL: absoluteURL(paths.callbackTo(paths.settingsTab(ORGANIZATIONS_TAB))),
      }),
    { invalidates: [], successMessage: format(text.verifySent, { email }) },
  );
  const queryClient = useQueryClient();
  const [rechecking, setRechecking] = React.useState(false);
  // Verifying happens in the email, maybe in another tab: read the session and invitations again.
  const recheck = async () => {
    setRechecking(true);
    await queryClient.invalidateQueries({ queryKey: authKeys.all });
    setRechecking(false);
  };
  return (
    <SettingsCard
      action={
        <>
          <Button disabled={rechecking} onClick={() => void recheck()} variant="ghost">
            {text.verifiedIt}
          </Button>
          <Button
            aria-busy={send.isPending || undefined}
            disabled={send.isPending}
            onClick={() => send.mutate()}
            variant="outline"
          >
            {send.isPending && <Spinner data-icon="inline-start" />}
            {text.sendVerification}
          </Button>
        </>
      }
      description={text.verifyToSee}
      title={text.receivedTitle}
    />
  );
}

export function ReceivedInvitationsCard({ client }: { client: OrganizationClient }) {
  const text = useOrganizationText();
  const user = useSession().data?.user;
  const invitations = useReceivedInvitations(client);
  // better-auth lists the invitations sent to an email only once it's verified.
  if (user && isAuthError(invitations.error, "EMAIL_VERIFICATION_REQUIRED_FOR_INVITATION")) {
    return <VerifyToSeeInvitations email={user.email} />;
  }
  if (!invitations.data?.length) return null;
  return (
    <SettingsCard description={text.receivedDescription} title={text.receivedTitle}>
      <ul aria-label={text.receivedTitle} className="divide-y">
        {invitations.data.map((invitation) => (
          <ReceivedInvitationRow client={client} invitation={invitation} key={invitation.id} />
        ))}
      </ul>
    </SettingsCard>
  );
}
