// oxlint-disable react/only-export-components react-doctor/only-export-components
import { toFumadocsSource } from "@fumadocs/astro/source";
import { createPress, recommendedPreset } from "@fumapress/astro/config";
import { getCollection } from "astro:content";
import { lucideIconsPlugin } from "fumadocs-core/source/plugins/lucide-icons";

import { baseOptions } from "./src/layout-config";
import { ogImage } from "./src/components/og-image";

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
  preset: recommendedPreset({
    ogImage: {
      async getImage(page) {
        const { title, description } = await this.getPageData(page);
        // Slugs start with the docs folder: ["docs", "auth", "two-factor"]. Pages inside a suite
        // show it, like "Auth"; the suite's own page and top-level pages, like Installation, don't.
        const [, suite, ...rest] = page.slugs;
        const section =
          suite && rest.length > 0 ? suite[0]!.toUpperCase() + suite.slice(1) : undefined;
        return { node: ogImage({ title, description, section }) };
      },
    },
  }),
});
