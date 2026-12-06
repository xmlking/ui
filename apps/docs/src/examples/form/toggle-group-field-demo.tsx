import {
  AlignCenterIcon,
  AlignLeftIcon,
  AlignRightIcon,
  BoldIcon,
  ItalicIcon,
  UnderlineIcon,
} from "lucide-react";

import { useAppForm } from "@xmlking/ui/components/form/use-app-form";
import { SubmittedValues } from "#examples/form/submitted-values";

export default function ToggleGroupFieldDemo() {
  const form = useAppForm({ defaultValues: { align: "left", marks: ["bold"] as string[] } });
  return (
    <form.AppForm>
      <form.FormWrapper className="w-full max-w-sm">
        <form.AppField name="align">
          {(field) => (
            <field.ToggleGroupField
              label="Alignment"
              options={[
                { label: <AlignLeftIcon />, value: "left", "aria-label": "Left" },
                { label: <AlignCenterIcon />, value: "center", "aria-label": "Center" },
                { label: <AlignRightIcon />, value: "right", "aria-label": "Right" },
              ]}
              variant="outline"
            />
          )}
        </form.AppField>
        <form.AppField name="marks">
          {(field) => (
            <field.ToggleGroupField
              label="Text style"
              multiple
              options={[
                { label: <BoldIcon />, value: "bold", "aria-label": "Bold" },
                { label: <ItalicIcon />, value: "italic", "aria-label": "Italic" },
                { label: <UnderlineIcon />, value: "underline", "aria-label": "Underline" },
              ]}
              variant="outline"
            />
          )}
        </form.AppField>
        <form.SubmitButton>Apply</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
