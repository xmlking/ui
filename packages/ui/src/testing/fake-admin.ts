import type {
  AdminClient,
  AdminSession,
  AdminUser,
} from "@/registry/ui-sdk/components/auth/admin/admin-client";
import type { AuthErrorShape, AuthResult, Session } from "@/registry/ui-sdk/lib/auth/auth-client";

type Context = {
  call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>>;
  me(): { user: AdminUser; session: AdminSession } | undefined;
  users(): AdminUser[];
  createUser(input: { name: string; email: string; password?: string }): AdminUser;
  setPassword(userId: string, password: string): void;
  removeUser(userId: string): void;
  revokeSessions(userId: string): void;
  /** Signs in as `userId` in a new session, keeping the admin's to come back to. */
  impersonate(userId: string, adminId: string): void;
  /** Back to the admin's session, ending the impersonation. */
  stopImpersonating(): boolean;
};

const ok = <T>(data: T): AuthResult<T> => ({ data, error: null });
const fail = (status: number, code: string): AuthResult<never> => ({
  data: null,
  error: { status, statusText: String(status), code, message: code } satisfies AuthErrorShape,
});

// better-auth's admin roles: `admin` may do all but impersonate other admins; `user` nothing.
const ADMIN = {
  user: [
    "create",
    "list",
    "set-role",
    "ban",
    "impersonate",
    "delete",
    "set-password",
    "get",
    "update",
  ],
  session: ["list", "revoke", "delete"],
};
const ROLES: Record<string, Record<string, string[]>> = { admin: ADMIN, user: {} };

export function hasAdminPermission(
  role: string | null | undefined,
  permissions: Record<string, string[]>,
) {
  return (role ?? "user").split(",").some((one) => {
    const granted = ROLES[one.trim()] ?? {};
    return Object.entries(permissions).every(([resource, actions]) =>
      actions.every((action) => granted[resource]?.includes(action)),
    );
  });
}

const isAdmin = (user: AdminUser) =>
  (user.role ?? "user").split(",").some((one) => one.trim() === "admin");

/** better-auth's admin plugin with its default roles, over the fake's users and sessions. */
export function createFakeAdmin(context: Context) {
  function allowed<T>(
    permissions: Record<string, string[]>,
    denied: string,
    run: (me: { user: AdminUser; session: Session }) => AuthResult<T>,
  ) {
    return context.call(() => {
      const me = context.me();
      if (!me) return fail(401, "UNAUTHORIZED");
      if (!hasAdminPermission(me.user.role, permissions)) return fail(403, denied);
      return run(me);
    });
  }

  const find = (userId: string) => context.users().find((user) => user.id === userId);

  function target<T>(userId: string, run: (user: AdminUser) => AuthResult<T>) {
    const user = find(userId);
    return user ? run(user) : fail(404, "USER_NOT_FOUND");
  }

  const api: AdminClient["admin"] = {
    listUsers: ({ query }) =>
      allowed({ user: ["list"] }, "YOU_ARE_NOT_ALLOWED_TO_LIST_USERS", () => {
        const field = query.searchField ?? "email";
        const term = query.searchValue?.toLowerCase();
        const matches = (value: string) => {
          if (!term) return true;
          const text = value.toLowerCase();
          if (query.searchOperator === "starts_with") return text.startsWith(term);
          if (query.searchOperator === "ends_with") return text.endsWith(term);
          return text.includes(term);
        };
        const sortBy = (query.sortBy ?? "createdAt") as keyof AdminUser;
        const direction = query.sortDirection === "desc" ? -1 : 1;
        const all = context
          .users()
          .filter((user) => matches(String(user[field] ?? "")))
          .toSorted((a, b) => {
            const left = a[sortBy] ?? "";
            const right = b[sortBy] ?? "";
            return (left < right ? -1 : left > right ? 1 : 0) * direction;
          });
        const offset = Number(query.offset ?? 0);
        const limit = query.limit === undefined ? all.length : Number(query.limit);
        return ok({ users: all.slice(offset, offset + limit), total: all.length });
      }),
    createUser: ({ email, name, password, role }) =>
      allowed({ user: ["create"] }, "YOU_ARE_NOT_ALLOWED_TO_CREATE_USERS", () => {
        if (context.users().some((user) => user.email === email)) {
          return fail(400, "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL");
        }
        const user = context.createUser({ name, email, password });
        user.role = role ?? "user";
        return ok({ user });
      }),
    setRole: ({ userId, role }) =>
      allowed({ user: ["set-role"] }, "YOU_ARE_NOT_ALLOWED_TO_CHANGE_USERS_ROLE", () =>
        target(userId, (user) => {
          if (!role.split(",").every((one) => one.trim() in ROLES)) {
            return fail(400, "YOU_ARE_NOT_ALLOWED_TO_SET_NON_EXISTENT_VALUE");
          }
          user.role = role;
          return ok({ user });
        }),
      ),
    banUser: ({ userId, banReason, banExpiresIn }) =>
      allowed({ user: ["ban"] }, "YOU_ARE_NOT_ALLOWED_TO_BAN_USERS", (me) =>
        target(userId, (user) => {
          if (user.id === me.user.id) return fail(400, "YOU_CANNOT_BAN_YOURSELF");
          user.banned = true;
          user.banReason = banReason ?? null;
          user.banExpires = banExpiresIn ? new Date(Date.now() + banExpiresIn * 1000) : null;
          context.revokeSessions(user.id);
          return ok({ user });
        }),
      ),
    unbanUser: ({ userId }) =>
      allowed({ user: ["ban"] }, "YOU_ARE_NOT_ALLOWED_TO_BAN_USERS", () =>
        target(userId, (user) => {
          user.banned = false;
          user.banReason = null;
          user.banExpires = null;
          return ok({ user });
        }),
      ),
    setUserPassword: ({ userId, newPassword }) =>
      allowed({ user: ["set-password"] }, "YOU_ARE_NOT_ALLOWED_TO_SET_USERS_PASSWORD", () =>
        target(userId, (user) => {
          if (newPassword.length < 8) return fail(400, "PASSWORD_TOO_SHORT");
          context.setPassword(user.id, newPassword);
          return ok({ status: true });
        }),
      ),
    revokeUserSessions: ({ userId }) =>
      allowed({ session: ["revoke"] }, "YOU_ARE_NOT_ALLOWED_TO_REVOKE_USERS_SESSIONS", () =>
        target(userId, (user) => {
          context.revokeSessions(user.id);
          return ok({ success: true });
        }),
      ),
    impersonateUser: ({ userId }) =>
      allowed({ user: ["impersonate"] }, "YOU_ARE_NOT_ALLOWED_TO_IMPERSONATE_USERS", (me) =>
        target(userId, (user) => {
          if (
            isAdmin(user) &&
            !hasAdminPermission(me.user.role, { user: ["impersonate-admins"] })
          ) {
            return fail(403, "YOU_CANNOT_IMPERSONATE_ADMINS");
          }
          context.impersonate(user.id, me.user.id);
          return ok({ user });
        }),
      ),
    stopImpersonating: () =>
      context.call(() =>
        context.stopImpersonating()
          ? ok({ success: true })
          : fail(400, "YOU_ARE_NOT_IMPERSONATING_ANYONE"),
      ),
    removeUser: ({ userId }) =>
      allowed({ user: ["delete"] }, "YOU_ARE_NOT_ALLOWED_TO_DELETE_USERS", (me) =>
        target(userId, (user) => {
          if (user.id === me.user.id) return fail(400, "YOU_CANNOT_REMOVE_YOURSELF");
          context.removeUser(user.id);
          return ok({ success: true });
        }),
      ),
    checkRolePermission: ({ role, permissions }) => hasAdminPermission(role, permissions),
  };
  return api;
}
