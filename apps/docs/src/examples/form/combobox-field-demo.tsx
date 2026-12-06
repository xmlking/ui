import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const countries = [
  "Argentina",
  "Australia",
  "Brazil",
  "Canada",
  "France",
  "Germany",
  "India",
  "Japan",
  "Kenya",
  "Mexico",
  "Netherlands",
  "Norway",
  "Portugal",
  "Spain",
  "Sweden",
  "United Kingdom",
  "United States",
].map((name) => ({ label: name, value: name.toLowerCase().replaceAll(" ", "-") }));

export default function ComboboxFieldDemo() {
  const form = useAppForm({
    defaultValues: { country: undefined as string | undefined },
    validators: { onSubmit: z.object({ country: z.string("Choose a country") }) },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="country">
          {(field) => (
            <field.ComboboxField
              clearable
              label="Country"
              options={countries}
              placeholder="Search countries…"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Continue</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
