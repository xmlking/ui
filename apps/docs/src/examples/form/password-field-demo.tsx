import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function PasswordFieldDemo() {
  const form = useAppForm({
    defaultValues: { password: "" },
    validators: {
      onChange: z.object({
        password: z.string().min(8, "At least 8 characters").regex(/[0-9]/, "Include a number"),
      }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="password">
          {(field) => (
            <field.PasswordField
              autoComplete="new-password"
              description="8 or more characters, with a number."
              label="New password"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Change password</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
