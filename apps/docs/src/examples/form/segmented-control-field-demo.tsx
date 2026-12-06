import { LayoutGridIcon, ListIcon, TableIcon } from "lucide-react";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function SegmentedControlFieldDemo() {
  const form = useAppForm({ defaultValues: { view: "list", billing: "monthly" } });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="billing">
          {(field) => (
            <field.SegmentedControlField
              label="Billing"
              options={[
                { label: "Monthly", value: "monthly" },
                { label: "Yearly · save 20%", value: "yearly" },
              ]}
            />
          )}
        </form.AppField>
        <form.AppField name="view">
          {(field) => (
            <field.SegmentedControlField
              label="View"
              options={[
                {
                  label: (
                    <>
                      <ListIcon /> List
                    </>
                  ),
                  value: "list",
                },
                {
                  label: (
                    <>
                      <LayoutGridIcon /> Grid
                    </>
                  ),
                  value: "grid",
                },
                {
                  label: (
                    <>
                      <TableIcon /> Table
                    </>
                  ),
                  value: "table",
                },
              ]}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Save</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
