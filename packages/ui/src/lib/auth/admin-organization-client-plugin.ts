import type { BetterAuthClientPlugin } from "better-auth/client";

import type { adminOrganization } from "@/registry/ui-sdk/lib/auth/admin-organization-plugin";

/** The client side of `adminOrganization()`: `authClient.adminOrganization.list()` and so on. */
export const adminOrganizationClient = () =>
  ({
    id: "admin-organization",
    $InferServerPlugin: {} as ReturnType<typeof adminOrganization>,
    pathMethods: { "/admin-organization/list": "GET" },
  }) satisfies BetterAuthClientPlugin;
