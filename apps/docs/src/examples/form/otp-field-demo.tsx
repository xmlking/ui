import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function OTPFieldDemo() {
  const form = useAppForm({
    defaultValues: { code: "" },
    validators: { onSubmit: z.object({ code: z.string().length(6, "Enter all 6 digits") }) },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="code">
          {(field) => (
            <field.OTPField
              description="We sent a code to your phone."
              label="Verification code"
              pattern="digits"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Verify</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
