import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { BookIcon } from "lucide-react";

export const baseOptions: BaseLayoutProps = {
  githubUrl: "https://github.com/xmlking/ui",
  nav: {
    title: <span className="font-semibold">xmlking/ui</span>,
  },
  links: [{ text: "Docs", url: "/docs", icon: <BookIcon />, active: "nested-url" }],
};
