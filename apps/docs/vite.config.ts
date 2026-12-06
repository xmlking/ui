import { defineConfig } from "vite-plus";

// Vite+ task config only: Astro reads its Vite settings from astro.config.ts.
export default defineConfig({
  run: {
    tasks: {
      // Tasks run in a clean environment: pass the deploy URL settings through.
      build: { command: "astro build", cache: { env: ["SITE_URL", "DOCS_BASE_PATH"] } },
    },
  },
});
