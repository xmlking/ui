import { Step, Steps } from "fumadocs-ui/components/steps";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import defaultMdxComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";

import { ComponentPreview } from "#components/component-preview";
import { InstallCommand } from "#components/install-command";

const mdxComponents = {
  ...defaultMdxComponents,
  ComponentPreview,
  InstallCommand,
  Step,
  Steps,
  Tab,
  Tabs,
} satisfies MDXComponents;

// oxlint-disable-next-line import/no-default-export
export default mdxComponents;
