import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";
import { playwright } from "vite-plus/test/browser-playwright";

export default defineConfig({
  // Specs that import the theme CSS see the real styles and animations. Components
  // compile with React Compiler, as they will in apps that install them.
  plugins: [tailwindcss(), react({ compiler: true })],
  resolve: {
    // The registry's import paths, which shadcn rewrites on install.
    alias: { "@/registry/ui-sdk": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "browser",
          include: ["tests/**/*.test.{ts,tsx}"],
          exclude: ["tests/**/*.server.test.ts"],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
        },
      },
      {
        // Server plugins, against a real better-auth in memory.
        extends: true,
        test: { name: "server", include: ["tests/**/*.server.test.ts"], environment: "node" },
      },
    ],
  },
  run: {
    tasks: {
      // Writes the repo's root registry.json from src/; REGISTRY_REF pins internal deps.
      "registry:generate": {
        command: "vpx scripts/build-registry.ts",
        cache: { env: ["REGISTRY_REF"] },
      },
      // Fails when the committed registry.json is out of date with src/.
      "registry:check": {
        command: "vpx scripts/build-registry.ts --check",
        cache: { env: ["REGISTRY_REF"] },
      },
      "registry:validate": {
        command: "shadcn registry validate --cwd ../..",
        dependsOn: ["registry:check"],
      },
    },
  },
});
