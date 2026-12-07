# @xmlking/ui

The source of the `xmlking/ui` shadcn GitHub registry: component suites for shadcn's `ui-sdk-*` styles, on [Vercel UI SDK](https://ui-sdk.dev). The shadcn CLI reads the repo's root `registry.json` and these source files straight from GitHub.

## Layout

```
src/
  components/
    form/                       the form suite
      suite.ts                  its core item, items, bundle and install notes
      *-field.tsx               one item per field
      use-app-form.starter.tsx  ships with the core, installs as use-app-form.tsx
      use-app-form.tsx          the form-fields bundle: registers every field
      (other files)             the core item: context, base-field, form-wrapper, …
    sumo/                       primitives: rating, segmented-control, file-upload, toaster
      suite.ts
    auth/                       the auth views; suite.ts declares lib/auth/ too
    ui/                         vendored from shadcn's ui-sdk-nova style; never published
  lib/
    auth/                       the auth layer: provider, query hooks, paths, errors, text, plugin type,
                                and server plugins items ship, like admin-organization-plugin.ts
  testing/                      the fake better-auth client and the docs' AuthDemo; never published
  styles/globals.css            the ui-sdk-nova theme the apps use, plus the popup exit rule
scripts/
  build-registry.ts             writes ../../registry.json from src/components
  suite.ts                      the suite.ts types
tests/                          specs, mirroring src/: browser specs, and *.server.test.ts in Node
```

**Imports.** Registry files import each other as `@/registry/ui-sdk/…` (mapped to `src/` by `tsconfig.json` and `vite.config.ts`), never with relative or `#` paths. shadcn rewrites `@/registry/<style>/…` to the installing project's aliases; anything else is installed as written and breaks there. App code in this repo (docs demos, `apps/web`) imports the same files as `@xmlking/ui/components/…` through this package's exports; the apps keep the `@/registry/ui-sdk` alias only so these files' own imports resolve.

**Installs.** Every file installs through an explicit `target`: `components/<suite>/` for components, `lib/<suite>/` for an item's `lib` files (as `registry:lib`, which shadcn rewrites to the app's `lib` alias). shadcn otherwise guesses from the source path, and it matched the `ui/` of `packages/ui/`.

**Styles.** Suite components build on the project's own shadcn components (`toggleVariants`, `Button`, `Field`, …) and theme tokens, never one style's sizes, so they look right in every `ui-sdk-*` style.

## Tasks

Run from the workspace root:

```bash
vp test                                   # browser specs (Chromium), and server specs (Node)
vp run @xmlking/ui#registry:generate      # write registry.json
vp run @xmlking/ui#registry:validate      # fail if registry.json is stale, then shadcn validate
REGISTRY_REF=v0.1.0 vp run @xmlking/ui#registry:generate   # pin internal deps for a release
```

The generator infers each item's dependencies from its imports:

- `@/registry/ui-sdk/components/ui/<name>`: a bare shadcn dependency like `field`, which resolves against the installing project's style.
- `@/registry/ui-sdk/components/<suite>/<file>` or `@/registry/ui-sdk/lib/<suite>/<file>`: the item that owns the file, as `xmlking/ui/<item>` (with `#REGISTRY_REF` when set).
- npm packages: pinned to this package's `package.json` versions; `react` and `react-dom` are left to the app.
- Suite cores (or every item of a suite without one) also declare the ui-sdk base packages (`@ui-sdk/react`, `@ui-sdk/core`, `class-variance-authority`, `cn`, `lucide-react`), which shadcn's ui-sdk items import without declaring.

It fails on a file no item claims, two items with one name, a relative or unprefixed import, or an npm import that isn't a dependency.

## Adding an item

1. Add `src/components/<suite>/<name>.tsx`, importing with `@/registry/ui-sdk/…`.
2. Add `<name>` with a title and description to the suite's `suite.ts` `items`.
3. Form fields: register it in `use-app-form.tsx`, the bundle.
4. Add a demo in `apps/docs/src/examples/<suite>/<name>-demo.tsx` (shown by `<ComponentPreview name="<name>" />`) and a docs page in `apps/docs/src/content/docs/<suite>/`.
5. Cover it in `tests/components/<suite>/`, then run `registry:generate`. A better-auth server plugin an item ships gets a `*.server.test.ts` spec too, on a real better-auth with the memory adapter: the browser specs' fake can't show how it drives better-auth.

## Adding a suite

1. Create `src/components/<suite>/suite.ts` with `defineSuite({ core?, items, bundle?, itemDocs? })`. An item owns `<name>.tsx` unless it lists `files` (paths in the suite folder, subfolders allowed); the core and items can also own `lib` files of `src/lib/<suite>/`.
2. Add its files, a docs section in `apps/docs/src/content/docs/<suite>/` (list it in that folder's parent `meta.json`) and specs.
3. Item names are unique across the registry, so prefix them when a name could clash (`auth-sign-in`).

Vendor a shadcn component the suite needs with `bunx shadcn add <name>` from this folder: it lands in `src/components/ui/`.
