import type { AuthCall, AuthClient, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";

export type Organization = {
  id: string;
  name: string;
  slug: string;
  logo?: string | null;
  createdAt: Date;
};

export type OrganizationMember = {
  id: string;
  organizationId: string;
  userId: string;
  /** One role, or several joined with commas, like `"admin,member"`. */
  role: string;
  createdAt: Date;
  user: { id: string; name: string; email: string; image?: string | null };
};

export type OrganizationInvitation = {
  id: string;
  organizationId: string;
  email: string;
  role: string;
  status: string;
  inviterId: string;
  expiresAt: Date;
  teamId?: string | null;
};

export type FullOrganization = Organization & {
  members: OrganizationMember[];
  invitations: OrganizationInvitation[];
};

/** An invitation as its recipient sees it, with the organization's name. */
export type ReceivedInvitation = OrganizationInvitation & {
  organizationName: string;
  organizationSlug: string;
  inviterEmail: string;
};

/** What permissions a role grants, by resource, like `{ member: ["create", "delete"] }`. */
export type Permissions = Record<string, string[]>;

type Query<Q> = { query?: Q };

/** A better-auth client with `organizationClient()` from better-auth/client/plugins. */
export type OrganizationClient = AuthClient & {
  organization: {
    create: AuthCall<{ name: string; slug: string; logo?: string }>;
    update: AuthCall<{
      data: { name?: string; slug?: string; logo?: string };
      organizationId?: string;
    }>;
    delete: AuthCall<{ organizationId: string }>;
    setActive: AuthCall<{ organizationId?: string | null }>;
    list(): Promise<AuthResult<Organization[]>>;
    getFullOrganization(
      input?: Query<{ organizationId?: string }>,
    ): Promise<AuthResult<FullOrganization | null>>;
    checkSlug: AuthCall<{ slug: string }>;
    listMembers(
      input?: Query<{ limit?: number; offset?: number; organizationId?: string }>,
    ): Promise<AuthResult<{ members: OrganizationMember[]; total: number }>>;
    removeMember: AuthCall<{ memberIdOrEmail: string; organizationId?: string }>;
    updateMemberRole: AuthCall<{ memberId: string; role: string; organizationId?: string }>;
    leave: AuthCall<{ organizationId: string }>;
    inviteMember: AuthCall<{
      email: string;
      role: "admin" | "member" | "owner";
      organizationId?: string;
      resend?: boolean;
      /** With teams on, the team they join when they accept. */
      teamId?: string;
    }>;
    cancelInvitation: AuthCall<{ invitationId: string }>;
    acceptInvitation: AuthCall<{ invitationId: string }>;
    rejectInvitation: AuthCall<{ invitationId: string }>;
    getInvitation(input: { query: { id: string } }): Promise<AuthResult<ReceivedInvitation>>;
    listInvitations(
      input?: Query<{ organizationId?: string }>,
    ): Promise<AuthResult<OrganizationInvitation[]>>;
    listUserInvitations(): Promise<
      AuthResult<(OrganizationInvitation & { organizationName: string })[]>
    >;
    /** Checks a role's permissions in the browser, against the client's `roles`. */
    checkRolePermission(input: {
      role: "admin" | "member" | "owner";
      permissions: Permissions;
    }): boolean;
  };
};

export type Team = { id: string; name: string; organizationId: string; createdAt: Date };
export type TeamMember = { id: string; teamId: string; userId: string; createdAt: Date };

/** With `organizationClient({ teams: { enabled: true } })`. */
export type OrganizationTeamsClient = OrganizationClient & {
  organization: {
    createTeam: AuthCall<{ name: string; organizationId?: string }>;
    updateTeam: AuthCall<{ teamId: string; data: { name?: string } }>;
    removeTeam: AuthCall<{ teamId: string; organizationId?: string }>;
    listTeams(input?: Query<{ organizationId?: string }>): Promise<AuthResult<Team[]>>;
    setActiveTeam: AuthCall<{ teamId?: string | null }>;
    listUserTeams(): Promise<AuthResult<Team[]>>;
    listTeamMembers(input?: Query<{ teamId?: string }>): Promise<AuthResult<TeamMember[]>>;
    addTeamMember: AuthCall<{ teamId: string; userId: string }>;
    removeTeamMember: AuthCall<{ teamId: string; userId: string }>;
  };
};

export type OrganizationRole = {
  id: string;
  role: string;
  permission: Permissions;
  organizationId: string;
};

/** With `organizationClient({ dynamicAccessControl: { enabled: true } })`. */
export type OrganizationRolesClient = OrganizationClient & {
  organization: {
    createRole: AuthCall<{ role: string; permission: Permissions; organizationId?: string }>;
    updateRole: AuthCall<{
      roleId?: string;
      roleName?: string;
      data: { permission?: Permissions; roleName?: string };
      organizationId?: string;
    }>;
    deleteRole: AuthCall<{ roleId?: string; roleName?: string; organizationId?: string }>;
    listRoles(input?: Query<{ organizationId?: string }>): Promise<AuthResult<OrganizationRole[]>>;
  };
};
