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

const reviewers = [
  {
    label: "shadcn",
    value: "shadcn",
    image: "https://github.com/shadcn.png",
    description: "Design systems",
  },
  {
    label: "Lee Robinson",
    value: "leerob",
    image: "https://github.com/leerob.png",
    description: "Developer experience",
  },
  {
    label: "Evil Rabbit",
    value: "evilrabbit",
    image: "https://github.com/evilrabbit.png",
    description: "Brand and illustration",
  },
  { label: "Ada Lovelace", value: "ada", description: "No image, so no avatar" },
  { label: "Grace Hopper", value: "grace", description: "Compilers" },
];

export default function MultiSelectFieldDemo() {
  const form = useAppForm({
    defaultValues: {
      frameworks: ["react"],
      reviewers: ["shadcn", "leerob", "evilrabbit", "grace"],
    },
    validators: {
      onSubmit: z.object({
        frameworks: z.array(z.string()).min(1, "Pick at least one"),
        reviewers: z.array(z.string()),
      }),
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
        <form.AppField name="reviewers">
          {(field) => (
            <field.MultiSelectField
              description="Shows two chips; the rest collapse behind “+N more”."
              label="Reviewers"
              maxShownItems={2}
              options={reviewers}
            />
          )}
        </form.AppField>
        <form.SubmitButton>Save stack</form.SubmitButton>
        <SubmittedValues />
      </form.FormWrapper>
    </form.AppForm>
  );
}
