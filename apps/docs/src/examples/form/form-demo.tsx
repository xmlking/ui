import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

const schema = z.object({
  name: z.string().min(2, "Enter your name"),
  email: z.email("Enter a valid email address"),
  role: z.string("Pick a role"),
  terms: z.literal(true, "Accept the terms to continue"),
});

/** A whole form: schema validation, a summary of errors, submit and reset. */
export default function FormDemo() {
  const form = useAppForm({
    defaultValues: { name: "", email: "", role: undefined as string | undefined, terms: false },
    validators: { onSubmit: schema },
    onSubmit: async () => {
      await new Promise((resolve) => setTimeout(resolve, 600));
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper
        className="w-full max-w-md"
        description="Every field below comes from xmlking/ui/form-fields."
        label="Join the team"
      >
        <form.AppField name="name">{(field) => <field.TextField label="Name" />}</form.AppField>
        <form.AppField name="email">
          {(field) => <field.TextField label="Email" type="email" />}
        </form.AppField>
        <form.AppField name="role">
          {(field) => (
            <field.SelectField
              label="Role"
              options={[
                { label: "Engineer", value: "engineer" },
                { label: "Designer", value: "designer" },
                { label: "Product", value: "product" },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="terms">
          {(field) => <field.CheckboxField label="I accept the terms" />}
        </form.AppField>
        <form.FormErrors />
        <div className="flex gap-2">
          <form.SubmitButton>Join</form.SubmitButton>
          <form.ResetButton>Reset</form.ResetButton>
        </div>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
