import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";

import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { useFreshSession } from "@/registry/ui-sdk/components/auth/settings/fresh-session";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { AuthSession, User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * Changes the sign-in email. better-auth changes an unverified email at once (with
 * `updateEmailWithoutVerification`) and otherwise emails a confirmation link, so the toast says
 * which happened. The server needs `user.changeEmail.enabled`.
 */
export function ChangeEmailCard({ user }: { user: User }) {
  const { emailCard: text } = useLocalization();
  const paths = useAuthPaths();
  const queryClient = useQueryClient();
  const check = useAuthValidators();
  const fresh = useFreshSession();
  const submitError = useSubmitError({
    USER_ALREADY_EXISTS: "newEmail",
    USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "newEmail",
    INVALID_EMAIL: "newEmail",
  });

  const change = useAuthMutation(
    (client, newEmail: string) =>
      client.changeEmail({ newEmail, callbackURL: absoluteURL(paths.settingsTab("account")) }),
    {
      toastErrors: false,
      // Runs after the session is refetched, so it shows whether the email changed yet.
      onSuccess: (_data, newEmail) => {
        form.reset();
        const session = queryClient.getQueryData<AuthSession | null>(authKeys.session());
        toast.success(
          session?.user.email === newEmail ? text.changed : format(text.sent, { email: newEmail }),
        );
      },
    },
  );

  const form = useAuthForm({
    defaultValues: { newEmail: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          newEmail:
            check.email(value.newEmail) ??
            (value.newEmail.trim().toLowerCase() === user.email.toLowerCase()
              ? text.sameEmail
              : undefined),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await change.mutateAsync(value.newEmail.trim());
        } catch (error) {
          if (fresh.confirm(error, () => void form.handleSubmit())) return undefined;
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  return (
    <form.AppForm>
      <SettingsCard
        action={<form.SubmitButton>{text.submit}</form.SubmitButton>}
        description={
          <>
            {text.description} <span className="font-medium text-foreground">{user.email}</span>
          </>
        }
        title={text.title}
      >
        <form.FormWrapper>
          <form.AppField name="newEmail">
            {(field) => <field.TextField autoComplete="email" label={text.newEmail} type="email" />}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
        {fresh.prompt}
      </SettingsCard>
    </form.AppForm>
  );
}
