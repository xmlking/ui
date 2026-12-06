import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function TextareaFieldDemo() {
  const form = useAppForm({
    defaultValues: { bio: "" },
    validators: { onSubmit: z.object({ bio: z.string().min(10, "Tell us a bit more") }) },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="bio">
          {(field) => (
            <field.TextareaField
              label="Bio"
              maxLength={160}
              placeholder="I build forms that don't fight back."
              showCount
            />
          )}
        </form.AppField>
        <form.SubmitButton>Save</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
