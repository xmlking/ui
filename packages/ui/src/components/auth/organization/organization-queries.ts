import { queryOptions, useQuery } from "@tanstack/react-query";

import type {
  OrganizationClient,
  Permissions,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { authKeys, useSession } from "@/registry/ui-sdk/lib/auth/queries";

// Under the auth keys, so every auth mutation, like switching organization, refetches them.
export const organizationKeys = {
  all: () => [...authKeys.all, "organization"] as const,
  list: () => [...organizationKeys.all(), "list"] as const,
  active: (id: string | null | undefined) => [...organizationKeys.all(), "active", id] as const,
  members: (id: string | null | undefined, page: number, size: number) =>
    [...organizationKeys.all(), "members", id, page, size] as const,
  userInvitations: () => [...organizationKeys.all(), "user-invitations"] as const,
  invitation: (id: string) => [...organizationKeys.all(), "invitation", id] as const,
  teams: (id: string | null | undefined) => [...organizationKeys.all(), "teams", id] as const,
  roles: (id: string | null | undefined) => [...organizationKeys.all(), "roles", id] as const,
};

export const organizationsQueryOptions = (client: OrganizationClient) =>
  queryOptions({
    queryKey: organizationKeys.list(),
    queryFn: () => unwrap(client.organization.list()),
  });

export function useOrganizations(client: OrganizationClient) {
  return useQuery(organizationsQueryOptions(client));
}

/** Invitations the signed-in user has received and not answered yet. */
export function useReceivedInvitations(client: OrganizationClient) {
  return useQuery({
    queryKey: organizationKeys.userInvitations(),
    queryFn: async () =>
      (await unwrap(client.organization.listUserInvitations())).filter(
        (invitation) => invitation.status === "pending",
      ),
  });
}

/** The session's active organization, by id; `null` without one. */
export function useActiveOrganizationId() {
  const session = useSession().data?.session as
    | { activeOrganizationId?: string | null }
    | undefined;
  return session?.activeOrganizationId ?? null;
}

/** The active organization with its members and invitations, or `null` without one. */
export function useActiveOrganization(client: OrganizationClient) {
  const id = useActiveOrganizationId();
  return useQuery({
    queryKey: organizationKeys.active(id),
    queryFn: () =>
      id
        ? unwrap(client.organization.getFullOrganization({ query: { organizationId: id } }))
        : null,
  });
}

/** The signed-in user's membership of the active organization. */
export function useActiveMember(client: OrganizationClient) {
  const userId = useSession().data?.user.id;
  const organization = useActiveOrganization(client).data;
  return organization?.members.find((member) => member.userId === userId);
}

/**
 * Whether the signed-in user's role in the active organization allows `permissions`, like
 * `{ member: ["delete"] }`, checked in the browser against the client's roles. It hides
 * actions the server would refuse; the server still decides.
 */
export function useCan(client: OrganizationClient) {
  const member = useActiveMember(client);
  return (permissions: Permissions) =>
    Boolean(
      member &&
      member.role.split(",").some((role) =>
        client.organization.checkRolePermission({
          role: role.trim() as "admin" | "member" | "owner",
          permissions,
        }),
      ),
    );
}
