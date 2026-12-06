import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAccounts, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

type PasswordValues = {
  currentPassword: string;
  newPassword: string;
  revokeOtherSessions: boolean;
};

function ChangePasswordForm() {
  const { passwordCard: text } = useLocalization();
  const check = useAuthValidators();
  const submitError = useSubmitError({
    INVALID_PASSWORD: "currentPassword",
    PASSWORD_TOO_SHORT: "newPassword",
    PASSWORD_TOO_LONG: "newPassword",
  });

  const change = useAuthMutation((client, value: PasswordValues) => client.changePassword(value), {
    toastErrors: false,
    successMessage: text.changed,
    invalidates: [authKeys.sessions()],
  });

  const form = useAuthForm({
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      revokeOtherSessions: true,
    } as PasswordValues,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          currentPassword: check.password(value.currentPassword),
          newPassword: check.newPassword(value.newPassword),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await change.mutateAsync(value);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ formApi }) => formApi.reset(),
  });

  return (
    <form.AppForm>
      <SettingsCard
        action={<form.SubmitButton>{text.submit}</form.SubmitButton>}
        description={text.description}
        title={text.title}
      >
        <form.FormWrapper>
          <form.AppField name="currentPassword">
            {(field) => <field.PasswordField label={text.currentPassword} />}
          </form.AppField>
          <form.AppField name="newPassword">
            {(field) => (
              <field.PasswordField autoComplete="new-password" label={text.newPassword} />
            )}
          </form.AppField>
          <form.PasswordStrength name="newPassword" />
          <form.AppField name="revokeOtherSessions">
            {(field) => <field.CheckboxField label={text.revokeOtherSessions} />}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </SettingsCard>
    </form.AppForm>
  );
}

/** better-auth's password reset also sets a first password, for accounts made with a provider. */
function SetPassword({ user }: { user: User }) {
  const { passwordCard: text } = useLocalization();
  const paths = useAuthPaths();
  const send = useAuthMutation(
    (client) =>
      client.requestPasswordReset({
        email: user.email,
        redirectTo: absoluteURL(paths.resetPassword),
      }),
    { invalidates: [], successMessage: format(text.linkSent, { email: user.email }) },
  );
  return (
    <SettingsCard
      action={
        <Button
          aria-busy={send.isPending || undefined}
          disabled={send.isPending}
          onClick={() => send.mutate()}
          variant="outline"
        >
          {send.isPending && <Spinner data-icon="inline-start" />}
          {text.sendLink}
        </Button>
      }
      description={text.noPassword}
      title={text.title}
    />
  );
}

/** Changes the password, or offers to set one when the account has none. */
export function ChangePasswordCard({ user }: { user: User }) {
  const { passwordCard: text } = useLocalization();
  const accounts = useAccounts();
  if (accounts.isPending) {
    return (
      <SettingsCard title={text.title}>
        <Skeleton className="h-24" />
      </SettingsCard>
    );
  }
  const hasPassword = accounts.data?.some((account) => account.providerId === "credential");
  return hasPassword || accounts.isError ? <ChangePasswordForm /> : <SetPassword user={user} />;
}
