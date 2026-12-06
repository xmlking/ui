import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export function UpdateNameCard({ user }: { user: User }) {
  const { common, nameCard: text } = useLocalization();
  const check = useAuthValidators();
  const submitError = useSubmitError();

  const update = useAuthMutation((client, name: string) => client.updateUser({ name }), {
    toastErrors: false,
    successMessage: text.saved,
  });

  const form = useAuthForm({
    defaultValues: { name: user.name },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ name: check.name(value.name) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await update.mutateAsync(value.name.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ value, formApi }) => formApi.reset({ name: value.name.trim() }),
  });

  return (
    <form.AppForm>
      <SettingsCard
        action={<form.SubmitButton>{common.save}</form.SubmitButton>}
        description={text.description}
        title={text.title}
      >
        <form.FormWrapper>
          <form.AppField name="name">
            {(field) => (
              <field.TextField
                autoComplete="name"
                classNames={{ label: "sr-only" }}
                label={common.name}
              />
            )}
          </form.AppField>
          <form.FormError />
        </form.FormWrapper>
      </SettingsCard>
    </form.AppForm>
  );
}
