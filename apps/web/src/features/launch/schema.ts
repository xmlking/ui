import { z } from "zod";

/** What the form edits and the server checks. Attachments stay in the browser. */
export const launchSchema = z.object({
  name: z.string().trim().min(2, "Give your project a name"),
  slug: z.string().regex(/^[a-z0-9-]{3,30}$/, "3–30 lowercase letters, numbers or dashes"),
  description: z.string().max(280, "Keep it under 280 characters"),
  plan: z.enum(["starter", "pro", "enterprise"], "Choose a plan"),
  billing: z.enum(["monthly", "yearly"]),
  seats: z.number("How many seats?").int().min(1).max(500),
  addons: z.array(z.string()).max(3, "Three add-ons at most"),
  region: z.string("Pick a region"),
  owner: z.string("Pick an owner"),
  reviewers: z.array(z.email("Reviewers are email addresses")).min(1, "Add a reviewer"),
  tags: z.array(z.string().min(2)).max(6, "Six tags at most"),
  kickoff: z.iso.date("Pick a kickoff date"),
  window: z.tuple([z.iso.date(), z.iso.date()], "Pick a launch window"),
  budget: z.tuple([z.number(), z.number()]),
  visibility: z.enum(["private", "internal", "public"]),
  confidence: z.number("How confident are you?").min(1, "How confident are you?"),
  notifications: z.object({ email: z.boolean(), slack: z.boolean() }),
  deployKey: z.string().min(12, "Deploy keys are 12+ characters"),
  code: z.string().length(6, "Enter the 6-digit code we sent"),
  terms: z.literal(true, "Accept the terms to launch"),
  source: z.string(),
});

/** The form also holds attachments, which never leave the browser in this demo. */
export const launchFormSchema = launchSchema.extend({ attachments: z.array(z.file()) });

export type LaunchInput = z.input<typeof launchSchema>;
