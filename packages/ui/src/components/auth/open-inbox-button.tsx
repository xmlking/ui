import { cn } from "cn";
import { ExternalLinkIcon } from "lucide-react";
import type * as React from "react";

import { buttonVariants } from "@/registry/ui-sdk/components/ui/button";

import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";

type Inbox = { name: string; url: string };

const gmail = { name: "Gmail", url: "https://mail.google.com/mail/u/0/#inbox" };
const outlook = { name: "Outlook", url: "https://outlook.live.com/mail/0/" };
const yahoo = { name: "Yahoo Mail", url: "https://mail.yahoo.com/" };
const icloud = { name: "iCloud Mail", url: "https://www.icloud.com/mail" };
const proton = { name: "Proton Mail", url: "https://mail.proton.me/u/0/inbox" };

const INBOXES: Record<string, Inbox> = {
  "gmail.com": gmail,
  "googlemail.com": gmail,
  "outlook.com": outlook,
  "hotmail.com": outlook,
  "live.com": outlook,
  "msn.com": outlook,
  "yahoo.com": yahoo,
  "ymail.com": yahoo,
  "rocketmail.com": yahoo,
  "icloud.com": icloud,
  "me.com": icloud,
  "mac.com": icloud,
  "proton.me": proton,
  "protonmail.com": proton,
  "pm.me": proton,
};

/**
 * The webmail inbox of an address, from its domain, like Gmail for `@gmail.com`. Country
 * domains like `yahoo.co.uk` and `hotmail.fr` count too. `undefined` for any other domain.
 */
export function inboxFor(email: string): Inbox | undefined {
  const domain = email.trim().toLowerCase().split("@")[1];
  if (!domain) return undefined;
  const known = INBOXES[domain];
  if (known) return known;
  const [brand] = domain.split(".");
  if (brand === "yahoo") return yahoo;
  if (brand === "hotmail" || brand === "outlook" || brand === "live") return outlook;
  return undefined;
}

/**
 * "Open Gmail": a link to the inbox an email was sent to, in a new tab, for the check-your-email
 * screens. Renders nothing for addresses at other domains.
 */
export function OpenInboxButton({
  email,
  variant = "default",
  className,
}: {
  email: string | null | undefined;
  variant?: "default" | "outline" | "secondary";
  className?: string;
}): React.ReactNode {
  const { common } = useLocalization();
  const inbox = email ? inboxFor(email) : undefined;
  if (!inbox) return null;
  return (
    <a
      className={cn(buttonVariants({ variant }), className)}
      href={inbox.url}
      rel="noopener noreferrer"
      target="_blank"
    >
      {format(common.openInbox, { provider: inbox.name })}
      <ExternalLinkIcon aria-hidden="true" data-icon="inline-end" />
    </a>
  );
}
