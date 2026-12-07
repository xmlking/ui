import type {
  AuthErrorShape,
  AuthResult,
  Session,
  User,
} from "@/registry/ui-sdk/lib/auth/auth-client";
import type {
  FullOrganization,
  Organization,
  OrganizationInvitation,
  OrganizationMember,
  OrganizationRole,
  Permissions,
  Team,
  TeamMember,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";

/** An organization to seed the fake with: its members by email, and pending invitations. */
export type FakeOrganizationSeed = {
  name: string;
  slug: string;
  logo?: string;
  members: { email: string; role: string }[];
  invitations?: { email: string; role: string; inviter: string }[];
  teams?: { name: string; members?: string[] }[];
  roles?: { role: string; permission: Permissions }[];
};

type ActiveSession = Session & {
  activeOrganizationId?: string | null;
  activeTeamId?: string | null;
};

type Context = {
  call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>>;
  /** The signed-in user and their session, or `undefined`. */
  me(): { user: User; session: ActiveSession } | undefined;
  userByEmail(email: string): User | undefined;
  userById(id: string): User | undefined;
  /** Mails an invitation; its token is the invitation id. */
  sendInvitation(to: string, id: string): void;
  /** Every session that has this organization active has none. */
  clearActiveOrganization(organizationId: string): void;
  /** Like `allowUserToCreateOrganization`: only admins create organizations. */
  onlyAdminsCreate?: boolean;
};

const isAdmin = (user: User) =>
  ((user as User & { role?: string | null }).role ?? "")
    .split(",")
    .some((role) => role.trim() === "admin");

// better-auth's default roles, for the statements in `defaultStatements`.
const ALL: Permissions = {
  organization: ["update", "delete"],
  member: ["create", "update", "delete"],
  invitation: ["create", "cancel"],
  team: ["create", "update", "delete"],
  ac: ["create", "read", "update", "delete"],
};
const BUILT_IN: Record<string, Permissions> = {
  owner: ALL,
  admin: { ...ALL, organization: ["update"] },
  member: { ac: ["read"] },
};

const ok = <T>(data: T): AuthResult<T> => ({ data, error: null });
const fail = (status: number, code: string): AuthResult<never> => ({
  data: null,
  error: { status, statusText: String(status), code, message: code } satisfies AuthErrorShape,
});

export function createFakeOrganization(context: Context, seeds: FakeOrganizationSeed[] = []) {
  const organizations: Organization[] = [];
  const members: Omit<OrganizationMember, "user">[] = [];
  const invitations: OrganizationInvitation[] = [];
  const teams: Team[] = [];
  const teamMembers: TeamMember[] = [];
  const roles: OrganizationRole[] = [];
  const id = () => crypto.randomUUID();
  const now = () => new Date();

  function allows(role: string, organizationId: string, permissions: Permissions) {
    return role.split(",").some((one) => {
      const granted =
        BUILT_IN[one.trim()] ??
        roles.find(
          (custom) => custom.organizationId === organizationId && custom.role === one.trim(),
        )?.permission ??
        {};
      return Object.entries(permissions).every(([resource, actions]) =>
        actions.every((action) => granted[resource]?.includes(action)),
      );
    });
  }

  const withUser = (member: Omit<OrganizationMember, "user">): OrganizationMember => {
    const user = context.userById(member.userId)!;
    return {
      ...member,
      user: { id: user.id, name: user.name, email: user.email, image: user.image ?? null },
    };
  };

  /** Runs `run` as a member of the organization, if their role allows `permissions`. */
  function asMember<T>(
    organizationId: string | null | undefined,
    permissions: Permissions | undefined,
    run: (
      me: { user: User; session: ActiveSession },
      organization: Organization,
      member: Omit<OrganizationMember, "user">,
    ) => AuthResult<T>,
  ) {
    return context.call(() => {
      const me = context.me();
      if (!me) return fail(401, "UNAUTHORIZED");
      const orgId = organizationId ?? me.session.activeOrganizationId;
      if (!orgId) return fail(400, "NO_ACTIVE_ORGANIZATION");
      const organization = organizations.find((org) => org.id === orgId);
      if (!organization) return fail(400, "ORGANIZATION_NOT_FOUND");
      const member = members.find((m) => m.organizationId === orgId && m.userId === me.user.id);
      if (!member) return fail(403, "USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION");
      if (permissions && !allows(member.role, orgId, permissions)) {
        return fail(403, "YOU_ARE_NOT_ALLOWED_TO_UPDATE_THIS_ORGANIZATION");
      }
      return run(me, organization, member);
    });
  }

  function signedIn<T>(run: (me: { user: User; session: ActiveSession }) => AuthResult<T>) {
    return context.call(() => {
      const me = context.me();
      return me ? run(me) : fail(401, "UNAUTHORIZED");
    });
  }

  function addOrganization(name: string, slug: string, logo?: string) {
    const organization: Organization = {
      id: id(),
      name,
      slug,
      logo: logo ?? null,
      createdAt: now(),
    };
    organizations.push(organization);
    return organization;
  }

  function addMember(organizationId: string, userId: string, role: string) {
    members.push({ id: id(), organizationId, userId, role, createdAt: now() });
  }

  function invite(
    organizationId: string,
    email: string,
    role: string,
    inviterId: string,
    teamId?: string,
  ) {
    const invitation: OrganizationInvitation = {
      id: id(),
      organizationId,
      email,
      role,
      status: "pending",
      inviterId,
      expiresAt: new Date(Date.now() + 48 * 3600 * 1000),
      teamId: teamId ?? null,
    };
    invitations.push(invitation);
    context.sendInvitation(email, invitation.id);
    return invitation;
  }

  for (const seed of seeds) {
    const organization = addOrganization(seed.name, seed.slug, seed.logo);
    for (const { email, role } of seed.members) {
      const user = context.userByEmail(email);
      if (!user) throw new Error(`createFakeAuthClient: no seeded user ${email}`);
      addMember(organization.id, user.id, role);
    }
    for (const invitation of seed.invitations ?? []) {
      invite(
        organization.id,
        invitation.email,
        invitation.role,
        context.userByEmail(invitation.inviter)!.id,
      );
    }
    for (const team of seed.teams ?? []) {
      const created: Team = {
        id: id(),
        name: team.name,
        organizationId: organization.id,
        createdAt: now(),
      };
      teams.push(created);
      for (const email of team.members ?? []) {
        teamMembers.push({
          id: id(),
          teamId: created.id,
          userId: context.userByEmail(email)!.id,
          createdAt: now(),
        });
      }
    }
    for (const role of seed.roles ?? []) {
      roles.push({ id: id(), organizationId: organization.id, ...role });
    }
  }

  const full = (organization: Organization): FullOrganization => ({
    ...organization,
    members: members.filter((m) => m.organizationId === organization.id).map(withUser),
    invitations: invitations
      .filter((invitation) => invitation.organizationId === organization.id)
      .map((invitation) => ({ ...invitation })),
  });

  const received = (invitation: OrganizationInvitation) => {
    const organization = organizations.find((org) => org.id === invitation.organizationId)!;
    return {
      ...invitation,
      organizationName: organization.name,
      organizationSlug: organization.slug,
      inviterEmail: context.userById(invitation.inviterId)?.email ?? "",
    };
  };

  function removeOrganization(organization: Organization) {
    organizations.splice(organizations.indexOf(organization), 1);
    for (const list of [members, invitations, teams, roles] as { organizationId: string }[][]) {
      for (const item of list.filter((one) => one.organizationId === organization.id)) {
        list.splice(list.indexOf(item), 1);
      }
    }
    context.clearActiveOrganization(organization.id);
  }

  /** Like the `adminOrganization()` server plugin: only admins, members or not. */
  function asAdmin<T>(run: () => AuthResult<T>) {
    return signedIn((me) => (isAdmin(me.user) ? run() : fail(403, "YOU_ARE_NOT_AN_ADMIN")));
  }

  const adminApi = {
    list: ({ query }: { query: { searchValue?: string; limit?: number; offset?: number } }) =>
      asAdmin(() => {
        const term = query.searchValue?.trim().toLowerCase();
        const all = organizations
          .filter((org) => !term || org.name.toLowerCase().includes(term))
          .toReversed();
        const offset = query.offset ?? 0;
        return ok({
          organizations: all.slice(offset, offset + (query.limit ?? 10)).map((org) => ({
            ...org,
            memberCount: members.filter((m) => m.organizationId === org.id).length,
          })),
          total: all.length,
        });
      }),
    create: ({
      name,
      slug,
      logo,
      ownerEmail,
    }: {
      name: string;
      slug: string;
      logo?: string;
      ownerEmail: string;
    }) =>
      asAdmin(() => {
        const owner = context.userByEmail(ownerEmail.toLowerCase());
        if (!owner) return fail(400, "OWNER_NOT_FOUND");
        if (organizations.some((org) => org.slug === slug)) {
          return fail(400, "ORGANIZATION_ALREADY_EXISTS");
        }
        const organization = addOrganization(name, slug, logo || undefined);
        addMember(organization.id, owner.id, "owner");
        return ok({ ...organization });
      }),
    update: ({
      organizationId,
      data,
    }: {
      organizationId: string;
      data: { name?: string; slug?: string; logo?: string | null };
    }) =>
      asAdmin(() => {
        const organization = organizations.find((org) => org.id === organizationId);
        if (!organization) return fail(404, "ORGANIZATION_NOT_FOUND");
        if (
          data.slug &&
          organizations.some((o) => o.slug === data.slug && o.id !== organizationId)
        ) {
          return fail(400, "ORGANIZATION_SLUG_ALREADY_TAKEN");
        }
        Object.assign(organization, data);
        return ok({ ...organization });
      }),
    delete: ({ organizationId }: { organizationId: string }) =>
      asAdmin(() => {
        const organization = organizations.find((org) => org.id === organizationId);
        if (!organization) return fail(404, "ORGANIZATION_NOT_FOUND");
        removeOrganization(organization);
        return ok({ ...organization });
      }),
  };

  const api = {
    create: ({ name, slug, logo }: { name: string; slug: string; logo?: string }) =>
      signedIn((me) => {
        if (context.onlyAdminsCreate && !isAdmin(me.user)) {
          return fail(403, "YOU_ARE_NOT_ALLOWED_TO_CREATE_A_NEW_ORGANIZATION");
        }
        if (organizations.some((org) => org.slug === slug)) {
          return fail(400, "ORGANIZATION_SLUG_ALREADY_TAKEN");
        }
        const organization = addOrganization(name, slug, logo);
        addMember(organization.id, me.user.id, "owner");
        me.session.activeOrganizationId = organization.id;
        return ok({ ...organization });
      }),
    update: ({
      data,
      organizationId,
    }: {
      data: { name?: string; slug?: string; logo?: string };
      organizationId?: string;
    }) =>
      asMember(organizationId, { organization: ["update"] }, (_me, organization) => {
        if (
          data.slug &&
          organizations.some((org) => org.slug === data.slug && org.id !== organization.id)
        ) {
          return fail(400, "ORGANIZATION_SLUG_ALREADY_TAKEN");
        }
        Object.assign(organization, data, data.logo === "" ? { logo: null } : {});
        return ok({ ...organization });
      }),
    delete: ({ organizationId }: { organizationId: string }) =>
      asMember(organizationId, { organization: ["delete"] }, (_me, organization) => {
        removeOrganization(organization);
        return ok({ ...organization });
      }),
    setActive: ({ organizationId }: { organizationId?: string | null }) =>
      signedIn((me) => {
        if (
          organizationId &&
          !members.some((m) => m.organizationId === organizationId && m.userId === me.user.id)
        ) {
          return fail(403, "USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION");
        }
        me.session.activeOrganizationId = organizationId ?? null;
        me.session.activeTeamId = null;
        return ok(null);
      }),
    list: () =>
      signedIn((me) =>
        ok(
          organizations
            .filter((org) =>
              members.some((m) => m.organizationId === org.id && m.userId === me.user.id),
            )
            .map((org) => ({ ...org })),
        ),
      ),
    getFullOrganization: (input?: { query?: { organizationId?: string } }) =>
      signedIn((me) => {
        const orgId = input?.query?.organizationId ?? me.session.activeOrganizationId;
        const organization = organizations.find((org) => org.id === orgId);
        if (!organization) return ok(null);
        if (!members.some((m) => m.organizationId === organization.id && m.userId === me.user.id)) {
          return fail(403, "USER_IS_NOT_A_MEMBER_OF_THE_ORGANIZATION");
        }
        return ok(full(organization));
      }),
    checkSlug: ({ slug }: { slug: string }) =>
      context.call(() =>
        organizations.some((org) => org.slug === slug)
          ? fail(400, "ORGANIZATION_SLUG_ALREADY_TAKEN")
          : ok({ status: true }),
      ),
    listMembers: (input?: {
      query?: { limit?: number; offset?: number; organizationId?: string };
    }) =>
      asMember(input?.query?.organizationId, undefined, (_me, organization) => {
        const all = members.filter((m) => m.organizationId === organization.id);
        const offset = input?.query?.offset ?? 0;
        const limit = input?.query?.limit ?? 100;
        return ok({ members: all.slice(offset, offset + limit).map(withUser), total: all.length });
      }),
    removeMember: ({
      memberIdOrEmail,
      organizationId,
    }: {
      memberIdOrEmail: string;
      organizationId?: string;
    }) =>
      asMember(organizationId, { member: ["delete"] }, (_me, organization) => {
        const member = members.find(
          (m) =>
            m.organizationId === organization.id &&
            (m.id === memberIdOrEmail || context.userById(m.userId)?.email === memberIdOrEmail),
        );
        if (!member) return fail(400, "MEMBER_NOT_FOUND");
        members.splice(members.indexOf(member), 1);
        return ok({ member: withUserGone(member) });
      }),
    updateMemberRole: ({
      memberId,
      role,
      organizationId,
    }: {
      memberId: string;
      role: string;
      organizationId?: string;
    }) =>
      asMember(organizationId, { member: ["update"] }, (_me, organization) => {
        const member = members.find(
          (m) => m.id === memberId && m.organizationId === organization.id,
        );
        if (!member) return fail(400, "MEMBER_NOT_FOUND");
        member.role = role;
        return ok(withUser(member));
      }),
    leave: ({ organizationId }: { organizationId: string }) =>
      asMember(organizationId, undefined, (me, organization, member) => {
        const owners = members.filter(
          (m) => m.organizationId === organization.id && m.role.includes("owner"),
        );
        if (member.role.includes("owner") && owners.length === 1) {
          return fail(400, "YOU_CANNOT_LEAVE_THE_ORGANIZATION_AS_THE_ONLY_OWNER");
        }
        members.splice(members.indexOf(member), 1);
        if (me.session.activeOrganizationId === organization.id)
          me.session.activeOrganizationId = null;
        return ok(withUserGone(member));
      }),
    inviteMember: ({
      email,
      role,
      organizationId,
      teamId,
    }: {
      email: string;
      role: string;
      organizationId?: string;
      teamId?: string;
    }) =>
      asMember(organizationId, { invitation: ["create"] }, (me, organization) => {
        const user = context.userByEmail(email);
        if (
          user &&
          members.some((m) => m.organizationId === organization.id && m.userId === user.id)
        ) {
          return fail(400, "USER_IS_ALREADY_A_MEMBER_OF_THIS_ORGANIZATION");
        }
        if (
          invitations.some(
            (i) =>
              i.organizationId === organization.id && i.email === email && i.status === "pending",
          )
        ) {
          return fail(400, "USER_IS_ALREADY_INVITED_TO_THIS_ORGANIZATION");
        }
        if (teamId && !teams.some((t) => t.id === teamId && t.organizationId === organization.id)) {
          return fail(400, "TEAM_NOT_FOUND");
        }
        return ok({ ...invite(organization.id, email, role, me.user.id, teamId) });
      }),
    cancelInvitation: ({ invitationId }: { invitationId: string }) => {
      const invitation = invitations.find((i) => i.id === invitationId);
      return asMember(invitation?.organizationId ?? "missing", { invitation: ["cancel"] }, () => {
        invitation!.status = "canceled";
        return ok({ ...invitation! });
      });
    },
    acceptInvitation: ({ invitationId }: { invitationId: string }) =>
      answer(invitationId, (me, invitation) => {
        invitation.status = "accepted";
        addMember(invitation.organizationId, me.user.id, invitation.role);
        // Like better-auth with teams on: the invitation's team takes them in too.
        if (invitation.teamId) {
          teamMembers.push({
            id: id(),
            teamId: invitation.teamId,
            userId: me.user.id,
            createdAt: now(),
          });
        }
        return ok({ invitation: { ...invitation } });
      }),
    rejectInvitation: ({ invitationId }: { invitationId: string }) =>
      answer(invitationId, (_me, invitation) => {
        invitation.status = "rejected";
        return ok({ invitation: { ...invitation } });
      }),
    getInvitation: ({ query }: { query: { id: string } }) =>
      answer(query.id, (_me, invitation) => ok(received(invitation)), { anyStatus: true }),
    listInvitations: (input?: { query?: { organizationId?: string } }) =>
      asMember(input?.query?.organizationId, undefined, (_me, organization) =>
        ok(invitations.filter((i) => i.organizationId === organization.id).map((i) => ({ ...i }))),
      ),
    listUserInvitations: () =>
      signedIn((me) =>
        // Like better-auth: only a verified email may list the invitations sent to it.
        me.user.emailVerified
          ? ok(
              invitations
                .filter((invitation) => invitation.email === me.user.email)
                .map((invitation) => received(invitation)),
            )
          : fail(403, "EMAIL_VERIFICATION_REQUIRED_FOR_INVITATION"),
      ),
    checkRolePermission: ({ role, permissions }: { role: string; permissions: Permissions }) =>
      // Like the real client: it knows the built-in roles only.
      Boolean(BUILT_IN[role]) && allows(role, "", permissions),

    createTeam: ({ name, organizationId }: { name: string; organizationId?: string }) =>
      asMember(organizationId, { team: ["create"] }, (_me, organization) => {
        if (teams.some((t) => t.organizationId === organization.id && t.name === name)) {
          return fail(400, "TEAM_ALREADY_EXISTS");
        }
        const team: Team = { id: id(), name, organizationId: organization.id, createdAt: now() };
        teams.push(team);
        return ok({ ...team });
      }),
    updateTeam: ({ teamId, data }: { teamId: string; data: { name?: string } }) => {
      const team = teams.find((t) => t.id === teamId);
      return asMember(team?.organizationId ?? "missing", { team: ["update"] }, () => {
        Object.assign(team!, data);
        return ok({ ...team! });
      });
    },
    removeTeam: ({ teamId, organizationId }: { teamId: string; organizationId?: string }) =>
      asMember(organizationId, { team: ["delete"] }, () => {
        const team = teams.find((t) => t.id === teamId);
        if (!team) return fail(400, "TEAM_NOT_FOUND");
        // Like better-auth without `allowRemovingAllTeams`: an organization keeps one team.
        if (teams.filter((t) => t.organizationId === team.organizationId).length <= 1) {
          return fail(400, "UNABLE_TO_REMOVE_LAST_TEAM");
        }
        teams.splice(teams.indexOf(team), 1);
        return ok({ message: "Team removed successfully." });
      }),
    listTeams: (input?: { query?: { organizationId?: string } }) =>
      asMember(input?.query?.organizationId, undefined, (_me, organization) =>
        ok(teams.filter((t) => t.organizationId === organization.id).map((t) => ({ ...t }))),
      ),
    setActiveTeam: ({ teamId }: { teamId?: string | null }) =>
      signedIn((me) => {
        if (teamId && !teamMembers.some((tm) => tm.teamId === teamId && tm.userId === me.user.id)) {
          return fail(403, "USER_IS_NOT_A_MEMBER_OF_THE_TEAM");
        }
        me.session.activeTeamId = teamId ?? null;
        return ok(null);
      }),
    listUserTeams: () =>
      signedIn((me) =>
        ok(
          teams
            .filter((t) => teamMembers.some((tm) => tm.teamId === t.id && tm.userId === me.user.id))
            .map((t) => ({ ...t })),
        ),
      ),
    listTeamMembers: (input?: { query?: { teamId?: string } }) =>
      signedIn((me) => {
        const teamId = input?.query?.teamId ?? me.session.activeTeamId;
        // Like better-auth: only the team's own members see who's in it, whatever their role.
        if (!teamMembers.some((tm) => tm.teamId === teamId && tm.userId === me.user.id)) {
          return fail(400, "USER_IS_NOT_A_MEMBER_OF_THE_TEAM");
        }
        return ok(teamMembers.filter((tm) => tm.teamId === teamId).map((tm) => ({ ...tm })));
      }),
    addTeamMember: ({ teamId, userId }: { teamId: string; userId: string }) => {
      const team = teams.find((t) => t.id === teamId);
      return asMember(team?.organizationId ?? "missing", { member: ["update"] }, () => {
        const added: TeamMember = { id: id(), teamId, userId, createdAt: now() };
        teamMembers.push(added);
        return ok({ ...added });
      });
    },
    removeTeamMember: ({ teamId, userId }: { teamId: string; userId: string }) => {
      const team = teams.find((t) => t.id === teamId);
      return asMember(team?.organizationId ?? "missing", { member: ["delete"] }, () => {
        const index = teamMembers.findIndex((tm) => tm.teamId === teamId && tm.userId === userId);
        if (index >= 0) teamMembers.splice(index, 1);
        return ok({ message: "Team member removed successfully." });
      });
    },

    createRole: ({
      role,
      permission,
      organizationId,
    }: {
      role: string;
      permission: Permissions;
      organizationId?: string;
    }) =>
      asMember(organizationId, { ac: ["create"] }, (_me, organization) => {
        if (
          BUILT_IN[role] ||
          roles.some((r) => r.organizationId === organization.id && r.role === role)
        ) {
          return fail(400, "ROLE_NAME_IS_ALREADY_TAKEN");
        }
        const created: OrganizationRole = {
          id: id(),
          role,
          permission,
          organizationId: organization.id,
        };
        roles.push(created);
        return ok({ success: true, roleData: { ...created } });
      }),
    updateRole: ({
      roleName,
      roleId,
      data,
      organizationId,
    }: {
      roleId?: string;
      roleName?: string;
      data: { permission?: Permissions; roleName?: string };
      organizationId?: string;
    }) =>
      asMember(organizationId, { ac: ["update"] }, (_me, organization) => {
        const role = roles.find(
          (r) => r.organizationId === organization.id && (r.id === roleId || r.role === roleName),
        );
        if (!role) return fail(400, "ROLE_NOT_FOUND");
        if (data.permission) role.permission = data.permission;
        if (data.roleName) role.role = data.roleName;
        return ok({ success: true, roleData: { ...role } });
      }),
    deleteRole: ({
      roleName,
      roleId,
      organizationId,
    }: {
      roleId?: string;
      roleName?: string;
      organizationId?: string;
    }) =>
      asMember(organizationId, { ac: ["delete"] }, (_me, organization) => {
        if (roleName && BUILT_IN[roleName]) return fail(400, "CANNOT_DELETE_A_PRE_DEFINED_ROLE");
        const role = roles.find(
          (r) => r.organizationId === organization.id && (r.id === roleId || r.role === roleName),
        );
        if (!role) return fail(400, "ROLE_NOT_FOUND");
        if (
          members.some(
            (m) => m.organizationId === organization.id && m.role.split(",").includes(role.role),
          )
        ) {
          return fail(400, "ROLE_IS_ASSIGNED_TO_MEMBERS");
        }
        roles.splice(roles.indexOf(role), 1);
        return ok({ success: true });
      }),
    listRoles: (input?: { query?: { organizationId?: string } }) =>
      asMember(input?.query?.organizationId, { ac: ["read"] }, (_me, organization) =>
        ok(roles.filter((r) => r.organizationId === organization.id).map((r) => ({ ...r }))),
      ),
  };

  function withUserGone(member: Omit<OrganizationMember, "user">) {
    const user = context.userById(member.userId);
    return {
      ...member,
      user: { id: member.userId, name: user?.name ?? "", email: user?.email ?? "", image: null },
    };
  }

  /** The recipient answering, or reading, their invitation. */
  function answer<T>(
    invitationId: string,
    run: (
      me: { user: User; session: ActiveSession },
      invitation: OrganizationInvitation,
    ) => AuthResult<T>,
    { anyStatus = false } = {},
  ) {
    return signedIn((me) => {
      const invitation = invitations.find((i) => i.id === invitationId);
      if (!invitation || (!anyStatus && invitation.status !== "pending")) {
        return fail(400, "INVITATION_NOT_FOUND");
      }
      if (invitation.email !== me.user.email)
        return fail(403, "YOU_ARE_NOT_THE_RECIPIENT_OF_THE_INVITATION");
      return run(me, invitation);
    });
  }

  return {
    api,
    adminApi,
    /**
     * Whether a user may do this in an organization, like `hasPermission` with
     * `allowCreatorAllPermissions`, for other plugins' organization-owned things.
     */
    access: (userId: string, organizationId: string, permissions: Permissions) => {
      const member = members.find(
        (m) => m.userId === userId && m.organizationId === organizationId,
      );
      if (!member) return "not-member" as const;
      const owner = member.role.split(",").some((one) => one.trim() === "owner");
      return owner || allows(member.role, organizationId, permissions)
        ? ("allowed" as const)
        : ("forbidden" as const);
    },
    /** An organization's members' emails and roles, for specs. */
    membersOf: (slug: string) => {
      const organization = organizations.find((org) => org.slug === slug);
      return members
        .filter((m) => m.organizationId === organization?.id)
        .map((m) => ({ email: context.userById(m.userId)?.email, role: m.role }));
    },
    hasOrganization: (slug: string) => organizations.some((org) => org.slug === slug),
    idOf: (slug: string) => organizations.find((org) => org.slug === slug)?.id,
    /** A team's members' emails. */
    teamMembersOf: (slug: string, team: string) => {
      const organization = organizations.find((org) => org.slug === slug);
      const found = teams.find((t) => t.organizationId === organization?.id && t.name === team);
      return teamMembers
        .filter((tm) => tm.teamId === found?.id)
        .map((tm) => context.userById(tm.userId)?.email);
    },
    teamsOf: (slug: string) =>
      teams.filter((t) => t.organizationId === organizations.find((org) => org.slug === slug)?.id),
    /** Activates `slug` for whoever signs in next, like `signedInAs`. */
    activate: (session: ActiveSession, slug: string) => {
      session.activeOrganizationId = organizations.find((org) => org.slug === slug)?.id ?? null;
    },
  };
}
