import {
  AdditionalField,
  useAdditionalFieldCheck,
} from "@/registry/ui-sdk/components/auth/additional-field";
import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import {
  type AuthFieldValue,
  fromFieldValue,
  toFieldValue,
} from "@/registry/ui-sdk/lib/auth/fields";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

type Values = Record<string, AuthFieldValue>;

/**
 * The server's `user.additionalFields` from `<AuthProvider additionalFields>`, editable, saved
 * with `updateUser`. Fields with `settings: false` are left out; with none left, it's hidden.
 */
export function ProfileCard({ user }: { user: User }) {
  const { additionalFields } = useAuth();
  const { common, profileCard: text } = useLocalization();
  const checkField = useAdditionalFieldCheck();
  const fields = additionalFields.filter((field) => field.settings !== false);
  const submitError = useSubmitError(
    Object.fromEntries(
      fields.flatMap((field) => (field.errorCodes ?? []).map((code) => [code, field.name])),
    ),
  );
  const stored = user as User & Record<string, unknown>;

  const update = useAuthMutation(
    // The real client takes the server's additional fields; AuthClient types only its own.
    (client, values: Record<string, unknown>) => client.updateUser(values as { name?: string }),
    { toastErrors: false, successMessage: text.saved },
  );

  const form = useAuthForm({
    defaultValues: Object.fromEntries(
      fields.map((field) => [field.name, toFieldValue(field, stored[field.name])]),
    ) as Values,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors(
          Object.fromEntries(
            fields.map((field) => [field.name, checkField(field, value[field.name])]),
          ),
        ),
      onSubmitAsync: async ({ value }) => {
        try {
          await update.mutateAsync(
            Object.fromEntries(
              fields.map((field) => [field.name, fromFieldValue(field, value[field.name]) ?? null]),
            ),
          );
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ value, formApi }) => formApi.reset(value),
  });

  if (fields.length === 0) return null;
  return (
    <form.AppForm>
      <SettingsCard
        action={<form.SubmitButton>{common.save}</form.SubmitButton>}
        description={text.description}
        title={text.title}
      >
        <form.FormWrapper>
          {fields.map((field) => (
            <form.AppField key={field.name} name={field.name}>
              {() => <AdditionalField field={field} />}
            </form.AppField>
          ))}
          <form.FormError />
        </form.FormWrapper>
      </SettingsCard>
    </form.AppForm>
  );
}
