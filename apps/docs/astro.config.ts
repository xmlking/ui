import { fileURLToPath } from "node:url";

import press from "@fumapress/astro";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  // The deployed site, for canonical links, the sitemap and social images.
  site: process.env.SITE_URL ?? "http://localhost:4321",
  // The path the site is served under: /ui on GitHub Pages (xmlking.github.io/ui/).
  base: process.env.DOCS_BASE_PATH || "/",
  integrations: [
    press({
      components: "./src/mdx-components.tsx",
      collections: { docs: { dir: "src/content/docs" } },
      lastModified: true,
      rehypeCodeOptions: {
        themes: { light: "github-light", dark: "github-dark" },
      },
    }),
  ],
  vite: {
    resolve: {
      // Not for app code (that imports @xmlking/ui/components/…): resolves the registry
      // files' own @/registry/ui-sdk/… imports, the form shadcn rewrites on install.
      alias: {
        "@/registry/ui-sdk": fileURLToPath(new URL("../../packages/ui/src", import.meta.url)),
      },
      dedupe: [
        "react",
        "react-dom",
        "lucide-react",
        "@tanstack/react-form",
        "@ui-sdk/react",
        "@ui-sdk/core",
      ],
    },
    plugins: [tailwindcss()],
  },
});
