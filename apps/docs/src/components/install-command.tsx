import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";

/** This repository, a shadcn GitHub registry: items install as `xmlking/ui/<item>`. */
export const REGISTRY = "xmlking/ui";

const runners = { bun: "bunx --bun", pnpm: "pnpm dlx", npm: "npx", yarn: "yarn dlx" };

/** `shadcn add` for registry items, one tab per package manager. `ref` pins a tag or commit. */
export function InstallCommand({ items, ref }: { items: string; ref?: string }) {
  const addresses = items
    .split(/\s+/)
    .filter(Boolean)
    .map((name) => `${name.includes("/") ? name : `${REGISTRY}/${name}`}${ref ? `#${ref}` : ""}`)
    .join(" ");
  return (
    <Tabs groupId="package-manager" items={Object.keys(runners)} persist>
      {Object.entries(runners).map(([manager, runner]) => (
        <Tab key={manager} value={manager}>
          <DynamicCodeBlock code={`${runner} shadcn@latest add ${addresses}`} lang="bash" />
        </Tab>
      ))}
    </Tabs>
  );
}
