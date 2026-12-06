import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function CheckboxFieldDemo() {
  const form = useAppForm({
    defaultValues: { terms: false },
    validators: {
      onSubmit: z.object({ terms: z.literal(true, "Accept the terms to continue") }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="terms">
          {(field) => (
            <field.CheckboxField
              description="You can delete your account at any time."
              label="I accept the terms and privacy policy"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Create account</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
