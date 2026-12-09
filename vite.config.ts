import { defineConfig } from "vite-plus";

// Build output and generated types
const generated = [
  "**/.astro/**",
  "**/dist/**",
  "**/.output/**",
  "**/routeTree.gen.ts",
  "registry.json",
  // Agent skills installed with `skills add`; edits drift from skills-lock.json
  ".agents/skills/**",
  ".claude/skills/**",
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
    overrides: [
      {
        // Vendored from shadcn with `shadcn add`; local edits are lost on re-vendor.
        files: ["packages/ui/src/components/ui/**"],
        rules: { "typescript/restrict-template-expressions": "off" },
      },
    ],
    options: { typeAware: true, typeCheck: true },
  },
  test: {
    projects: ["packages/*"],
  },
  run: {
    cache: true,
  },
});
