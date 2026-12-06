import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function NumberFieldDemo() {
  const form = useAppForm({
    defaultValues: { seats: 5 as number | undefined },
    validators: {
      onSubmit: z.object({ seats: z.number("Enter a number").int().min(1).max(500) }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="seats">
          {(field) => (
            <field.NumberField
              description="Clear it to see undefined, not NaN."
              label="Seats"
              max={500}
              min={1}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Update plan</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
