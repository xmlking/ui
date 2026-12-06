import { cn } from "cn";
import { DynamicCodeBlock } from "fumadocs-ui/components/dynamic-codeblock";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import type * as React from "react";

// Every suite's demos, and their sources, from src/examples/<suite>/. Demo names are
// unique across suites, like item names. Demos are default exports.
const demos = import.meta.glob<React.ComponentType>("../examples/**/*-demo.tsx", {
  eager: true,
  import: "default",
});
const sources = import.meta.glob<string>("../examples/**/*-demo.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});

/**
 * The demo source as readers would write it: registry imports at the path `shadcn add`
 * installs to with default aliases, and without the docs-only SubmittedValues helper.
 */
function displaySource(source: string) {
  return source
    .replaceAll("@xmlking/ui/components/", "@/components/")
    .replace(/^import .* from "#examples\/.*";\n/gm, "")
    .replace(/^\s*<SubmittedValues \/>\n/gm, "")
    .trim();
}

const byName = (record: Record<string, unknown>, name: string) =>
  Object.entries(record).find(([path]) => path.endsWith(`/${name}-demo.tsx`))?.[1];

/** A live demo of `examples/<name>-demo.tsx` with its source in a second tab. */
export function ComponentPreview({ name, className }: { name: string; className?: string }) {
  const Demo = byName(demos, name) as React.ComponentType | undefined;
  const source = byName(sources, name) as string | undefined;
  if (!Demo || !source) {
    return <p className="text-fd-error">No demo named “{name}”.</p>;
  }
  return (
    <Tabs items={["Preview", "Code"]}>
      <Tab value="Preview">
        <div
          className={cn(
            "not-prose flex min-h-56 items-start justify-center rounded-lg bg-background p-6 text-foreground",
            className,
          )}
        >
          <Demo />
        </div>
      </Tab>
      <Tab value="Code">
        <DynamicCodeBlock code={displaySource(source)} lang="tsx" />
      </Tab>
    </Tabs>
  );
}
