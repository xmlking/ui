import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const plans = [
  { label: "Starter", value: "starter", description: "$0 · 1 project, community support" },
  { label: "Pro", value: "pro", description: "$20/mo · unlimited projects" },
  { label: "Enterprise", value: "enterprise", description: "Custom · SSO, audit logs, SLA" },
];

export default function RadioGroupFieldDemo() {
  const form = useAppForm({
    defaultValues: { plan: "" },
    validators: {
      onSubmit: z.object({ plan: z.enum(["starter", "pro", "enterprise"], "Choose a plan") }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-md">
        <form.AppField name="plan">
          {(field) => <field.RadioGroupField label="Plan" options={plans} variant="card" />}
        </form.AppField>
        <form.SubmitButton>Choose plan</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
