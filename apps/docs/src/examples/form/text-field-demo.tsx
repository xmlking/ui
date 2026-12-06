import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function TextFieldDemo() {
  const form = useAppForm({
    defaultValues: { email: "" },
    validators: { onSubmit: z.object({ email: z.email("Enter a valid email address") }) },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              description="We'll only use it for receipts."
              label="Email"
              placeholder="ada@example.com"
              tooltip="Your work email works best"
              type="email"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Subscribe</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
