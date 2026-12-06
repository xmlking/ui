import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const addons = [
  { label: "Analytics", value: "analytics", description: "Dashboards and exports" },
  { label: "Backups", value: "backups", description: "Daily, kept for 30 days" },
  { label: "Priority support", value: "support", description: "Replies within an hour" },
  { label: "SSO", value: "sso", description: "Enterprise plan only", disabled: true },
];

export default function CheckboxGroupFieldDemo() {
  const form = useAppForm({
    defaultValues: { addons: ["backups"] },
    validators: {
      onSubmit: z.object({
        addons: z.array(z.string()).min(1, "Pick at least one add-on").max(2, "Two at most"),
      }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="addons">
          {(field) => (
            <field.CheckboxGroupField
              description="Pick up to two."
              label="Add-ons"
              options={addons}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Continue</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
