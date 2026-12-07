import type {
  AuthCall,
  AuthClient,
  AuthResult,
  Session,
  User,
} from "@/registry/ui-sdk/lib/auth/auth-client";

/** A user as the admin plugin sees them: with a role, and whether they're banned. */
export type AdminUser = User & {
  role?: string | null;
  banned?: boolean | null;
  banReason?: string | null;
  banExpires?: Date | null;
};

/** A session the admin plugin made to impersonate a user has the admin's id. */
export type AdminSession = Session & { impersonatedBy?: string | null };

export type ListUsersQuery = {
  searchValue?: string;
  searchField?: "email" | "name";
  searchOperator?: "contains" | "starts_with" | "ends_with";
  limit?: number;
  offset?: number;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
};

/** A better-auth client with `adminClient()` from better-auth/client/plugins. */
export type AdminClient = AuthClient & {
  admin: {
    listUsers: AuthCall<{ query: ListUsersQuery }, { users: AdminUser[]; total: number }>;
    createUser: AuthCall<
      { email: string; name: string; password?: string; role?: "admin" | "user" },
      { user: AdminUser }
    >;
    /** Custom roles, from your access control, are names too. */
    setRole: AuthCall<{ userId: string; role: "admin" | "user" }, { user: AdminUser }>;
    /** `banExpiresIn` is in seconds; without it, the ban lasts until it's lifted. */
    banUser: AuthCall<
      { userId: string; banReason?: string; banExpiresIn?: number },
      { user: AdminUser }
    >;
    unbanUser: AuthCall<{ userId: string }, { user: AdminUser }>;
    setUserPassword: AuthCall<{ userId: string; newPassword: string }, { status: boolean }>;
    revokeUserSessions: AuthCall<{ userId: string }, { success: boolean }>;
    impersonateUser: AuthCall<{ userId: string }>;
    stopImpersonating(): Promise<AuthResult<unknown>>;
    removeUser: AuthCall<{ userId: string }, { success: boolean }>;
    /** Checked in the browser, against the roles given to `adminClient()`. */
    checkRolePermission(input: {
      role: "admin" | "user";
      permissions: Record<string, string[]>;
    }): boolean;
  };
};
