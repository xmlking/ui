import { cn } from "cn";
import { Building2Icon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui-sdk/components/ui/avatar";

import type { Organization } from "@/registry/ui-sdk/components/auth/organization/organization-client";
import { organizationText } from "@/registry/ui-sdk/components/auth/organization/organization-text";
import { initials } from "@/registry/ui-sdk/components/auth/user-avatar";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";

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
