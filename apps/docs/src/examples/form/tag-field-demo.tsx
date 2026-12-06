import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function TagFieldDemo() {
  const form = useAppForm({
    defaultValues: { tags: ["forms", "react"] },
    validators: {
      onSubmit: z.object({
        tags: z.array(z.string().min(2, "Tags are 2+ characters")).max(5, "Five tags at most"),
      }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="tags">
          {(field) => (
            <field.TagField
              description="Type a tag and press Enter."
              label="Tags"
              normalizeCreated={(text) => text.trim().toLowerCase().replaceAll(/\s+/g, "-")}
              suggestions={["accessibility", "design-systems", "tanstack", "typescript"]}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Publish</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
