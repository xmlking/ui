import { z } from "zod";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function FileUploadFieldDemo() {
  const form = useAppForm({
    defaultValues: { attachments: [] as File[] },
    validators: {
      onSubmit: z.object({ attachments: z.array(z.file()).min(1, "Attach at least one file") }),
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-md">
        <form.AppField name="attachments">
          {(field) => (
            <field.FileUploadField
              accept={[".pdf", "image/*"]}
              label="Attachments"
              maxFiles={3}
              maxSize={5_000_000}
              multiple
            />
          )}
        </form.AppField>
        <form.SubmitButton>Upload</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
