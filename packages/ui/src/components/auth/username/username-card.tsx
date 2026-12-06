import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { UsernameClient } from "@/registry/ui-sdk/components/auth/username/username-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const usernameText = {
  usernameOrEmail: "Username or email",
  username: "Username",
  usernameDescription: "{min} to {max} letters, numbers, underscores or dots.",
  required: "Enter your username or email.",
  usernameRequired: "Choose a username.",
  invalid: "Use {min} to {max} letters, numbers, underscores or dots.",
  taken: "That username is taken. Try another.",
  cardTitle: "Username",
  cardDescription: "Sign in with it instead of your email.",
  saved: "Username saved.",
};

/** The server's username rules: required, `minLength` to `maxLength` of `[a-zA-Z0-9_.]`. */
export function useUsernameCheck(minLength: number, maxLength: number) {
  const text = useLocalization("username", usernameText);
  const pattern = new RegExp(`^[a-zA-Z0-9_.]{${minLength},${maxLength}}$`);
  return (value: string) =>
    !value.trim()
      ? text.usernameRequired
      : pattern.test(value.trim())
        ? undefined
        : format(text.invalid, { min: minLength, max: maxLength });
}

/** Changes the username, checked as it's typed, with `updateUser({ username })`. */
export function UsernameCard({
  client,
  minLength,
  maxLength,
}: {
  client: UsernameClient;
  minLength: number;
  maxLength: number;
}) {
  const { common } = useLocalization();
  const text = useLocalization("username", usernameText);
  const check = useUsernameCheck(minLength, maxLength);
  const user = useSession().data?.user as { username?: string | null } | undefined;
  const current = user?.username ?? "";
  const submitError = useSubmitError({
    USERNAME_IS_ALREADY_TAKEN: "username",
    USERNAME_TOO_SHORT: "username",
    USERNAME_TOO_LONG: "username",
    INVALID_USERNAME: "username",
  });

  const update = useAuthMutation((_client, username: string) => client.updateUser({ username }), {
    toastErrors: false,
    successMessage: text.saved,
  });

  const form = useAuthForm({
    defaultValues: { username: current },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ username: check(value.username) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await update.mutateAsync(value.username.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ value, formApi }) => formApi.reset({ username: value.username.trim() }),
  });

  return (
    <form.AppForm>
      <SettingsCard
        action={<form.SubmitButton>{common.save}</form.SubmitButton>}
        description={text.cardDescription}
        title={text.cardTitle}
      >
        <form.FormWrapper>
          <form.AppField
            name="username"
            validators={{
              onChangeAsyncDebounceMs: 400,
              onChangeAsync: async ({ value }) => {
                const username = value.trim();
                if (
                  !username ||
                  username.toLowerCase() === current.toLowerCase() ||
                  check(username)
                ) {
                  return undefined;
                }
                const { data } = await client.isUsernameAvailable({ username });
                return data?.available === false ? text.taken : undefined;
              },
            }}
          >
            {(field) => (
              <field.TextField
                autoComplete="username"
                classNames={{ label: "sr-only" }}
                description={format(text.usernameDescription, { min: minLength, max: maxLength })}
                label={text.username}
              />
            )}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </SettingsCard>
    </form.AppForm>
  );
}
