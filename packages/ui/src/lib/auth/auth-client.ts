import type { Session, User } from "better-auth";

/** better-auth's error shape: `code` is its error code, like `INVALID_EMAIL_OR_PASSWORD`. */
export type AuthErrorShape = {
  code?: string;
  message?: string;
  status: number;
  statusText: string;
};

/** What every better-auth client call resolves to. */
export type AuthResult<T> = { data: T; error: null } | { data: null; error: AuthErrorShape };

export type AuthSession = { user: User; session: Session };

export type LinkedAccount = {
  id: string;
  providerId: string;
  accountId: string;
  createdAt: Date;
  updatedAt: Date;
  scopes: string[];
};

/** One better-auth client call: what plugin contracts are made of. */
export type AuthCall<Input, Output = unknown> = (input: Input) => Promise<AuthResult<Output>>;
type Call<Input, Output = unknown> = AuthCall<Input, Output>;

/**
 * The part of a better-auth client (`createAuthClient()` from `better-auth/react`) the auth
 * suite calls. Plugins extend it with their own methods, like `passkey` or `twoFactor`.
 */
export type AuthClient = {
  getSession(): Promise<AuthResult<AuthSession | null>>;
  signIn: {
    email: Call<{ email: string; password: string; rememberMe?: boolean; callbackURL?: string }>;
    /** `redirect: true` means the client is already sending the browser to the provider. */
    social: Call<
      { provider: string; callbackURL?: string; errorCallbackURL?: string },
      { redirect: boolean; url?: string }
    >;
  };
  signUp: {
    email: Call<{ name: string; email: string; password: string; callbackURL?: string }>;
  };
  signOut(): Promise<AuthResult<unknown>>;
  requestPasswordReset: Call<{ email: string; redirectTo?: string }>;
  resetPassword: Call<{ newPassword: string; token: string }>;
  sendVerificationEmail: Call<{ email: string; callbackURL?: string }>;
  /** Also takes the server's `user.additionalFields`, by name. */
  updateUser: Call<{ name?: string; image?: string | null }>;
  changeEmail: Call<{ newEmail: string; callbackURL?: string }>;
  changePassword: Call<{
    currentPassword: string;
    newPassword: string;
    revokeOtherSessions?: boolean;
  }>;
  listSessions(): Promise<AuthResult<Session[]>>;
  revokeSession: Call<{ token: string }>;
  revokeOtherSessions(): Promise<AuthResult<unknown>>;
  listAccounts(): Promise<AuthResult<LinkedAccount[]>>;
  linkSocial: Call<{ provider: string; callbackURL?: string }, { redirect: boolean; url?: string }>;
  unlinkAccount: Call<{ accountId: string }>;
  /**
   * Needs `user.deleteUser.enabled`. Without a password, the session must be fresh. With
   * `sendDeleteAccountVerification`, it emails a link and says so in `message`.
   */
  deleteUser: Call<
    { password?: string; callbackURL?: string; token?: string },
    { success: boolean; message: string }
  >;
};

export type { Session, User };
