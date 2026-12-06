import { metaLoader, pageLoader } from "@fumadocs/astro/loaders";
import { defineCollection } from "astro:content";

// collection names match `collections` of `press()` in astro.config.ts
export const collections = {
  docs: defineCollection({ loader: pageLoader("docs") }),
  meta: defineCollection({ loader: metaLoader("docs") }),
};
