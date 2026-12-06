// oxlint-disable react/only-export-components react-doctor/only-export-components
import { toFumadocsSource } from "@fumadocs/astro/source";
import { createPress, recommendedPreset } from "@fumapress/astro/config";
import { getCollection } from "astro:content";
import { lucideIconsPlugin } from "fumadocs-core/source/plugins/lucide-icons";

import { baseOptions } from "./src/layout-config";

// the collections and their MDX options are in src/content.config.ts and `press()` of astro.config.ts
export const app = createPress(
  {
    docs: toFumadocsSource(await getCollection("docs"), await getCollection("meta"), {
      baseDir: "docs",
    }),
  },
  { loaderPlugins: [lucideIconsPlugin()] },
);

const { children: _, ...layoutProps } = baseOptions;

// oxlint-disable-next-line import/no-default-export
export default app.config({
  site: {
    name: "xmlking/ui",
    git: { user: "xmlking", repo: "ui", branch: "main" },
  },
  ui: { layoutProps: () => layoutProps },
  preset: recommendedPreset(),
});
