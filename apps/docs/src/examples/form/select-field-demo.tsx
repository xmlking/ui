import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const timezones = [
  { label: "Pacific Time (US)", value: "America/Los_Angeles" },
  { label: "Eastern Time (US)", value: "America/New_York" },
  { label: "London", value: "Europe/London" },
  { label: "Tokyo", value: "Asia/Tokyo" },
];

export default function SelectFieldDemo() {
  const form = useAppForm({
    defaultValues: { timezone: undefined as string | undefined },
    validators: { onSubmit: z.object({ timezone: z.string("Pick a time zone") }) },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="timezone">
          {(field) => (
            <field.SelectField
              label="Time zone"
              options={timezones}
              placeholder="Select a time zone"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Save</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
