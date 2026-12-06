/**
 * Writes the repo's root registry.json, which makes this GitHub repository a shadcn registry:
 * `shadcn add xmlking/ui/<item>`. The CLI reads the source files straight from the repo, so
 * there is no build step; commit registry.json with the code it describes.
 *
 * - src/components/<suite>/suite.ts declares a suite: its core item, its items (each owning
 *   `<name>.tsx` unless it lists `files`), and an optional bundle. Items may also own files of
 *   src/lib/<suite>/, installed to lib/<suite>/. A suite file that no item claims is an error.
 * - src/components/ui/ is vendored from shadcn's style with `shadcn add` and never
 *   published: an import of it becomes a bare registryDependency, like "field", which resolves
 *   against the installing project's ui-sdk style.
 * - Every file installs to components/<suite>/ through an explicit `target`, so install paths
 *   never depend on how shadcn reads the source path (it matched the `ui/` of packages/ui/).
 *
 * Dependencies come from each file's imports. npm packages are pinned to this package's
 * package.json, so installs get what the specs ran against.
 *
 * Usage: vpx scripts/build-registry.ts [--check]
 *   --check        fail instead of writing when registry.json is out of date
 *   REGISTRY_REF   pin internal dependencies to a tag or commit (`xmlking/ui/form#v0.1.0`):
 *                  GitHub registries don't pass a ref on to an item's dependencies.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

import type { Suite, SuiteFile } from "./suite.ts";

const REPO = "xmlking/ui";
const NAMESPACE = "xmlking";
const REF = process.env.REGISTRY_REF;
/** Import prefix of the registry source; shadcn rewrites @/registry/<style>/… on install. */
const PREFIX = "@/registry/ui-sdk/";
/** The `dependencies` of shadcn's ui-sdk style `index` item, the style's base install. */
const STYLE_BASE_DEPENDENCIES = [
  "@ui-sdk/core",
  "@ui-sdk/react",
  "class-variance-authority",
  "cn",
  "lucide-react",
];
/** Packages the installing app already has. */
const PROVIDED = new Set(["react", "react-dom"]);
/** Suite files the generator reads but never publishes. */
const SUITE_META = "suite.ts";
/** The folder of components vendored from shadcn's style, imported as ${PREFIX}${VENDORED}<name>. */
const VENDORED = "components/ui/";

const pkgRoot = join(import.meta.dirname, "..");
const repoRoot = join(pkgRoot, "../..");
const src = join(pkgRoot, "src");
const output = join(repoRoot, "registry.json");
const pkg = JSON.parse(readFileSync(join(pkgRoot, "package.json"), "utf8")) as {
  dependencies: Record<string, string>;
};

type RegistryFile = { path: string; type: string; target?: string };
type RegistryItem = {
  name: string;
  type: string;
  title: string;
  description: string;
  author: string;
  dependencies?: string[];
  registryDependencies?: string[];
  files: RegistryFile[];
  css?: Record<string, Record<string, string>>;
  docs?: string;
};

const address = (item: string) => `${REPO}/${item}${REF ? `#${REF}` : ""}`;
/** A file's path inside its folder, without the extension: its module specifier's tail. */
const stem = (file: string) => file.replace(/\.tsx?$/, "");
/** Every file under `dir`, as paths relative to it. */
const filesIn = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
        .sort()
    : [];
/** A path in registry.json: relative to the repo root, where the CLI reads it. */
const repoPath = (file: string) => relative(repoRoot, file);

// --- Find the items, and which item owns each source module -------------------------

const suites: { name: string; dir: string; libDir: string; suite: Suite }[] = [];
for (const name of readdirSync(join(src, "components")).sort()) {
  const meta = join(src, "components", name, SUITE_META);
  if (!existsSync(meta)) continue;
  suites.push({
    name,
    dir: join(src, "components", name),
    libDir: join(src, "lib", name),
    suite: (await import(meta)).default,
  });
}

/** Module specifier without the prefix and extension → the item that owns it. */
const owner = new Map<string, string>();
const claim = (module: string, item: string) => {
  const current = owner.get(module);
  if (current && current !== item)
    throw new Error(`${module} is claimed by ${current} and ${item}`);
  owner.set(module, item);
};
const fileOf = (file: SuiteFile) => (typeof file === "string" ? file : file.file);
const itemFiles = (name: string, files: SuiteFile[] | undefined) => files ?? [`${name}.tsx`];

for (const { name: suite, dir, libDir, suite: def } of suites) {
  const claimAll = (item: string, files: SuiteFile[], lib: string[] = []) => {
    for (const file of files) claim(`components/${suite}/${stem(fileOf(file))}`, item);
    for (const file of lib) claim(`lib/${suite}/${stem(file)}`, item);
  };
  if (def.core) claimAll(def.core.name, def.core.files ?? [], def.core.lib);
  for (const [item, info] of Object.entries(def.items)) {
    claimAll(item, itemFiles(item, info.files), info.lib);
  }
  if (def.bundle) claim(`components/${suite}/${stem(def.bundle.file)}`, def.bundle.name);
  for (const [folder, base] of [
    [dir, "components"],
    [libDir, "lib"],
  ] as const) {
    for (const file of filesIn(folder)) {
      if (file !== SUITE_META && !owner.has(`${base}/${suite}/${stem(file)}`)) {
        throw new Error(`src/${base}/${suite}/${file}: add it to suite.ts (core or an item)`);
      }
    }
  }
}

// --- Dependencies from imports -------------------------------------------------------

function importsOf(file: string) {
  const source = readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "") // doc comments show example imports
    .replace(/^\s*\/\/.*$/gm, "");
  return [...source.matchAll(/(?:from|import)\s+"([^"]+)"/g)].map((match) => match[1]!);
}

function npmName(specifier: string) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0]!;
}

function resolveDeps(self: string, files: string[]) {
  const dependencies = new Set<string>();
  const registryDependencies = new Set<string>();
  for (const file of files) {
    for (const specifier of importsOf(file)) {
      if (specifier.startsWith(PREFIX)) {
        const module = specifier.slice(PREFIX.length);
        const item = owner.get(module);
        if (item) {
          if (item !== self) registryDependencies.add(address(item));
        } else if (module.startsWith(VENDORED)) {
          registryDependencies.add(module.slice(VENDORED.length)); // vendored from shadcn
        } else {
          throw new Error(`${repoPath(file)}: no item owns ${specifier}`);
        }
        continue;
      }
      if (specifier.startsWith(".") || specifier.startsWith("@/")) {
        throw new Error(`${repoPath(file)}: import ${specifier} as ${PREFIX}…`);
      }
      const name = npmName(specifier);
      if (name.startsWith("node:") || PROVIDED.has(name)) continue;
      const version = pkg.dependencies[name];
      if (!version)
        throw new Error(`${repoPath(file)}: ${name} isn't in package.json dependencies`);
      dependencies.add(`${name}@${version}`);
    }
  }
  return { dependencies, registryDependencies };
}

function item(
  name: string,
  type: string,
  info: { title: string; description: string },
  files: (RegistryFile & { source: string })[],
  extra: { css?: RegistryItem["css"]; docs?: string; base?: boolean } = {},
): RegistryItem {
  const { dependencies, registryDependencies } = resolveDeps(
    name,
    files.map((file) => file.source),
  );
  // shadcn's ui-sdk items import these without declaring them: `shadcn init -b ui-sdk`
  // installs them through the style's base item. Suite cores (or, without one, the items)
  // declare them, so a project that never ran that init still gets a working install.
  if (extra.base) {
    for (const dep of STYLE_BASE_DEPENDENCIES) dependencies.add(`${dep}@${pkg.dependencies[dep]}`);
  }
  return {
    name,
    type,
    title: info.title,
    description: info.description,
    author: `${NAMESPACE} (https://github.com/${NAMESPACE})`,
    ...(dependencies.size > 0 && { dependencies: [...dependencies].sort() }),
    ...(registryDependencies.size > 0 && {
      registryDependencies: [...registryDependencies].sort(),
    }),
    files: files.map(({ path, type, target }) => ({ path, type, ...(target && { target }) })),
    ...(extra.css && { css: extra.css }),
    ...(extra.docs && { docs: extra.docs }),
  };
}

function suiteFile(suite: string, dir: string, file: SuiteFile) {
  const name = fileOf(file);
  const source = join(dir, name);
  return {
    source,
    path: repoPath(source),
    type: "registry:component",
    target: `components/${suite}/${typeof file === "string" ? name : file.target}`,
  };
}

function libFile(suite: string, libDir: string, file: string) {
  const source = join(libDir, file);
  return { source, path: repoPath(source), type: "registry:lib", target: `lib/${suite}/${file}` };
}

function exportedComponent(file: string) {
  const match = readFileSync(file, "utf8").match(/export function ([A-Z]\w*)\b/);
  if (!match) throw new Error(`${repoPath(file)}: no exported component`);
  return match[1]!;
}

const items: RegistryItem[] = [];
for (const { name: suite, dir, libDir, suite: def } of suites) {
  const sources = (files: SuiteFile[], lib: string[] = []) => [
    ...files.map((file) => suiteFile(suite, dir, file)),
    ...lib.map((file) => libFile(suite, libDir, file)),
  ];
  if (def.core) {
    const { name, files = [], lib, css, docs, ...info } = def.core;
    items.push(
      item(name, "registry:component", info, sources(files, lib), { css, docs, base: true }),
    );
  }
  for (const [itemName, { files, lib, ...itemInfo }] of Object.entries(def.items)) {
    const itemSources = sources(itemFiles(itemName, files), lib);
    items.push(
      item(itemName, "registry:component", itemInfo, itemSources, {
        docs: def.itemDocs?.({
          name: itemName,
          exported: exportedComponent(itemSources[0]!.source),
        }),
        base: !def.core,
      }),
    );
  }
  if (def.bundle) {
    const { name: bundle, file, target, docs: bundleDocs, ...bundleInfo } = def.bundle;
    items.push(
      item(bundle, "registry:component", bundleInfo, [suiteFile(suite, dir, { file, target })], {
        docs: bundleDocs,
      }),
    );
  }
}

const names = new Set<string>();
for (const { name } of items) {
  if (names.has(name)) throw new Error(`two items are named "${name}"`);
  names.add(name);
}

const registry = {
  $schema: "https://ui.shadcn.com/schema/registry.json",
  name: NAMESPACE,
  homepage: `https://github.com/${REPO}`,
  items,
};
const json = `${JSON.stringify(registry, null, 2)}\n`;

if (process.argv.includes("--check")) {
  const current = existsSync(output) ? readFileSync(output, "utf8") : "";
  if (current !== json) {
    console.error("registry.json is out of date: run `vp run @xmlking/ui#registry:generate`.");
    process.exit(1);
  }
  console.log(`registry.json is up to date (${items.length} items).`);
} else {
  writeFileSync(output, json);
  console.log(
    `registry.json: ${items.length} items${REF ? `, internal deps pinned to #${REF}` : ""}`,
  );
}
