import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function SwitchFieldDemo() {
  const form = useAppForm({ defaultValues: { marketing: false, security: true } });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="security">
          {(field) => (
            <field.SwitchField
              description="Sign-ins from new devices, password changes."
              label="Security alerts"
            />
          )}
        </form.AppField>
        <form.AppField name="marketing">
          {(field) => (
            <field.SwitchField description="Product news, at most monthly." label="Newsletter" />
          )}
        </form.AppField>
        <form.SubmitButton>Save preferences</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
