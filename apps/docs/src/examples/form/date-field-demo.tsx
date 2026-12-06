import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function DateFieldDemo() {
  const form = useAppForm({
    defaultValues: {
      due: undefined as string | undefined,
      trip: undefined as [string, string] | undefined,
    },
    validators: {
      onSubmit: z.object({
        due: z.iso.date("Pick a due date"),
        trip: z.tuple([z.iso.date(), z.iso.date()], "Pick your travel dates"),
      }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="due">{(field) => <field.DateField label="Due date" />}</form.AppField>
        <form.AppField name="trip">
          {(field) => (
            <field.DateField
              description="Values are ISO dates, like 2026-12-05."
              label="Travel dates"
              maxDays={14}
              mode="range"
              months={2}
              placeholder="Pick a range"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Book</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
