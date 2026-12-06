import { defineConfig } from "vite-plus";

// Build output and generated types
const generated = [
  "**/.astro/**",
  "**/dist/**",
  "**/.output/**",
  "**/routeTree.gen.ts",
  "registry.json",
];

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: { ignorePatterns: generated },
  lint: {
    ignorePatterns: generated,
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    projects: ["packages/*"],
  },
  run: {
    cache: true,
  },
});
