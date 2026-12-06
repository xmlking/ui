import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const frameworks = [
  { label: "React", value: "react" },
  { label: "Vue", value: "vue" },
  { label: "Svelte", value: "svelte" },
  { label: "Solid", value: "solid" },
  { label: "Angular", value: "angular" },
  { label: "Qwik", value: "qwik" },
];

export default function MultiSelectFieldDemo() {
  const form = useAppForm({
    defaultValues: { frameworks: ["react"] },
    validators: {
      onSubmit: z.object({ frameworks: z.array(z.string()).min(1, "Pick at least one") }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="frameworks">
          {(field) => (
            <field.MultiSelectField
              description="Up to three. Type to search, or add your own."
              creatable
              label="Frameworks"
              maxSelected={3}
              normalizeCreated={(text) => text.trim().toLowerCase()}
              options={frameworks}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Save stack</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
