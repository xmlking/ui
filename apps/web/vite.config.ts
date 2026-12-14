import { fileURLToPath } from "node:url";

import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite-plus";

export default defineConfig({
  resolve: {
    alias: {
      // Not for app code (that imports @xmlking/ui/components/…): resolves the registry
      // files' own @/registry/ui-sdk/… imports, the form shadcn rewrites on install.
      "@/registry/ui-sdk": fileURLToPath(new URL("../../packages/ui/src", import.meta.url)),
    },
    dedupe: ["react", "react-dom", "@tanstack/react-form", "@ui-sdk/react", "@ui-sdk/core"],
  },
  plugins: [tailwindcss(), tanstackStart(), react({ compiler: true })],
});
