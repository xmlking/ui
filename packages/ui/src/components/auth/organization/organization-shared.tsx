import { cn } from "cn";
import { Building2Icon, ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import * as React from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui-sdk/components/ui/avatar";
import { Button } from "@/registry/ui-sdk/components/ui/button";

import type { Organization } from "@/registry/ui-sdk/components/auth/organization/organization-client";
import { organizationText } from "@/registry/ui-sdk/components/auth/organization/organization-text";
import { initials } from "@/registry/ui-sdk/components/auth/user-avatar";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";

export const BUILT_IN_ROLES = ["owner", "admin", "member"] as const;

export function useOrganizationText() {
  return useLocalization("organization", organizationText);
}

/** A role's name to show: the built-in ones from the text, custom ones as they're named. */
export function useRoleName() {
  const text = useOrganizationText();
  const names: Record<string, string> = {
    owner: text.owner,
    admin: text.admin,
    member: text.memberRole,
  };
  return (role: string) =>
    role
      .split(",")
      .map((one) => names[one.trim()] ?? one.trim())
      .join(", ");
}

/** The organization's logo, else its initials, on a rounded square. */
export function OrganizationLogo({
  organization,
  size = "default",
  className,
}: {
  organization?: Pick<Organization, "name" | "logo"> | null;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  return (
    <Avatar className={cn("rounded-md after:rounded-md", className)} size={size}>
      {organization?.logo && (
        <AvatarImage alt={organization.name} className="rounded-md" src={organization.logo} />
      )}
      <AvatarFallback className="rounded-md" delay={organization?.logo ? 600 : undefined}>
        {organization ? (
          initials({ name: organization.name, email: organization.name })
        ) : (
          <Building2Icon aria-hidden="true" className="size-4" />
        )}
      </AvatarFallback>
    </Avatar>
  );
}

/** One page of `items` at a time; the page stays in range as items come and go. */
export function usePage<T>(items: readonly T[], size: number) {
  const [wanted, setPage] = React.useState(0);
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(wanted, pages - 1);
  return { page, pages, setPage, items: items.slice(page * size, (page + 1) * size) };
}

/** "Page 2 of 3" with Previous and Next, shown only when there's more than one page. */
export function PageNav({
  page,
  pages,
  onPage,
  label,
}: {
  page: number;
  pages: number;
  onPage: (page: number) => void;
  /** What's paged, like "Members", naming the navigation for screen readers. */
  label: string;
}) {
  const text = useOrganizationText();
  if (pages <= 1) return null;
  return (
    <nav aria-label={label} className="flex items-center justify-end gap-2 pt-3">
      <span className="text-sm text-muted-foreground">
        {format(text.page, { page: page + 1, pages })}
      </span>
      <Button
        aria-label={text.previous}
        disabled={page === 0}
        onClick={() => onPage(page - 1)}
        size="icon-sm"
        variant="outline"
      >
        <ChevronLeftIcon aria-hidden="true" />
      </Button>
      <Button
        aria-label={text.next}
        disabled={page + 1 >= pages}
        onClick={() => onPage(page + 1)}
        size="icon-sm"
        variant="outline"
      >
        <ChevronRightIcon aria-hidden="true" />
      </Button>
    </nav>
  );
}
