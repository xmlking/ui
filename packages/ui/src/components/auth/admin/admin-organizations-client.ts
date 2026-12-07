import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** An organization as an admin sees it, with how many members it has. */
export type AdminOrganization = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  createdAt: Date;
  memberCount: number;
};

/** A better-auth client with `adminOrganizationClient()`, for the `adminOrganization()` server plugin. */
export type AdminOrganizationClient = AuthClient & {
  adminOrganization: {
    list: AuthCall<
      { query: { searchValue?: string; limit?: number; offset?: number } },
      { organizations: AdminOrganization[]; total: number }
    >;
    /** Makes `ownerEmail`'s account the owner; the admin doesn't join. */
    create: AuthCall<{ name: string; slug: string; logo?: string; ownerEmail: string }>;
    update: AuthCall<{
      organizationId: string;
      data: { name?: string; slug?: string; logo?: string | null };
    }>;
    delete: AuthCall<{ organizationId: string }>;
  };
};
