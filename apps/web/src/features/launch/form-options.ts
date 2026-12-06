import { formOptions } from "@tanstack/react-form";

import { type LaunchInput, launchFormSchema } from "./schema";
import { checkSlug } from "./server";

/** Shared by useAppForm and every withForm section, so their types line up. */
export const launchForm = formOptions({
  defaultValues: {
    name: "",
    slug: "",
    description: "",
    plan: undefined as LaunchInput["plan"] | undefined,
    billing: "monthly" as LaunchInput["billing"],
    seats: 5,
    addons: [] as string[],
    region: undefined as string | undefined,
    owner: undefined as string | undefined,
    reviewers: [] as string[],
    tags: ["web"],
    kickoff: undefined as string | undefined,
    window: undefined as [string, string] | undefined,
    budget: [2_000, 8_000],
    visibility: "internal" as LaunchInput["visibility"],
    confidence: undefined as number | undefined,
    notifications: { email: true, slack: false },
    deployKey: "",
    code: "",
    terms: false as boolean,
    source: "example-app",
    attachments: [] as File[],
  },
  validators: {
    onSubmit: launchFormSchema,
    // Runs once the schema passes; a `fields` answer marks those fields invalid.
    onSubmitAsync: async ({ value }) => {
      const { available } = await checkSlug({ data: value.slug });
      return available ? undefined : { fields: { slug: `“${value.slug}” is taken. Try another.` } };
    },
  },
});
