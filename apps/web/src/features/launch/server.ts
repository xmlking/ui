import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { launchSchema } from "./schema";

// A real app would ask its database; these slugs are taken.
const taken = new Set(["acme", "docs", "launch", "admin", "api"]);

/** Runs in the form's onSubmitAsync validator: its answer becomes a field error. */
export const checkSlug = createServerFn({ method: "GET" })
  .validator(z.string())
  .handler(async ({ data: slug }) => {
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { available: !taken.has(slug) };
  });

/** Validates again on the server: never trust the browser's checks alone. */
export const launchProject = createServerFn({ method: "POST" })
  .validator(
    launchSchema.extend({
      attachments: z.array(z.object({ name: z.string(), size: z.number() })),
    }),
  )
  .handler(async ({ data }) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (taken.has(data.slug)) throw new Error(`The slug "${data.slug}" was just taken`);
    return { id: crypto.randomUUID(), url: `https://${data.slug}.example.app`, name: data.name };
  });
