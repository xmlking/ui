import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function RatingFieldDemo() {
  const form = useAppForm({
    defaultValues: { rating: undefined as number | undefined, comment: "" },
    validators: { onSubmit: z.object({ rating: z.number("Rate your stay"), comment: z.string() }) },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="rating">
          {(field) => (
            <field.RatingField
              description="Half stars count."
              label="How was your stay?"
              size="lg"
              step={0.5}
            />
          )}
        </form.AppField>
        <form.AppField name="comment">
          {(field) => <field.TextareaField label="Anything else?" />}
        </form.AppField>
        <form.SubmitButton>Send review</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
