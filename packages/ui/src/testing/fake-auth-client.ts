import type {
  AuthClient,
  AuthErrorShape,
  AuthResult,
  LinkedAccount,
  Session,
  User,
} from "@/registry/ui-sdk/lib/auth/auth-client";
import type { EmailOTPClient } from "@/registry/ui-sdk/components/auth/email-otp/email-otp-client";
import type { MagicLinkClient } from "@/registry/ui-sdk/components/auth/magic-link/magic-link-client";
import type {
  Passkey,
  PasskeyClient,
} from "@/registry/ui-sdk/components/auth/passkey/passkey-client";
import type { AnonymousClient } from "@/registry/ui-sdk/components/auth/anonymous/anonymous-client";
import type { LastLoginMethodClient } from "@/registry/ui-sdk/components/auth/last-login-method/last-login-method-client";
import type { MultiSessionClient } from "@/registry/ui-sdk/components/auth/multi-session/multi-session-client";
import type {
  OrganizationRolesClient,
  OrganizationTeamsClient,
} from "@/registry/ui-sdk/components/auth/organization/organization-client";
import {
  createFakeOrganization,
  type FakeOrganizationSeed,
} from "@/registry/ui-sdk/testing/fake-organization";
import { createFakeApiKey, type FakeApiKeySeed } from "@/registry/ui-sdk/testing/fake-api-key";
import { createFakeAdmin } from "@/registry/ui-sdk/testing/fake-admin";
import {
  createFakeBilling,
  type FakeSubscriptionSeed,
} from "@/registry/ui-sdk/testing/fake-billing";
import type { BillingClient } from "@/registry/ui-sdk/components/auth/billing/billing-client";
import {
  createFakeAgentAuth,
  type FakeAgentSeed,
  type FakeCapability,
} from "@/registry/ui-sdk/testing/fake-agent-auth";
import type { AgentAuthClient } from "@/registry/ui-sdk/components/auth/agent-auth/agent-auth-client";
import type { AdminOrganizationClient } from "@/registry/ui-sdk/components/auth/admin/admin-organizations-client";
import { createFakeDevice, type FakeDeviceSeed } from "@/registry/ui-sdk/testing/fake-device";
import type { DeviceAuthorizationClient } from "@/registry/ui-sdk/components/auth/device-authorization/device-authorization-client";
import type {
  AdminClient,
  AdminSession,
  AdminUser,
} from "@/registry/ui-sdk/components/auth/admin/admin-client";
import type { ApiKeyClient } from "@/registry/ui-sdk/components/auth/api-key/api-key-client";
import type { TwoFactorClient } from "@/registry/ui-sdk/components/auth/two-factor/two-factor-client";
import type { UsernameClient } from "@/registry/ui-sdk/components/auth/username/username-client";

/**
 * An in-memory stand-in for a better-auth client, for specs and docs demos: no server, the
 * same calls, results and error codes. Not part of the registry.
 */

export type FakeUserSeed = {
  name: string;
  email: string;
  password?: string;
  emailVerified?: boolean;
  image?: string;
  /** Social accounts linked besides the password, like `["github"]`. */
  providers?: string[];
  /** Other signed-in devices, by user agent. */
  otherSessions?: string[];
  username?: string;
  /** Two-factor is on: signing in with a password then needs FAKE_TOTP_CODE or a backup code. */
  twoFactor?: boolean;
  /** Registered passkeys, by name. */
  passkeys?: string[];
  /** The admin plugin's role, like `"admin"`; `"user"` by default. */
  role?: string;
  /** Banned by an admin, so signing in fails. */
  banned?: boolean | { reason?: string; expires?: Date };
};

/** The code the fake's "authenticator app" always shows. */
export const FAKE_TOTP_CODE = "424242";

export type SentEmail = {
  to: string;
  kind:
    | "verification"
    | "reset-password"
    | "change-email"
    | "magic-link"
    | "sign-in-otp"
    | "two-factor-otp"
    | "verification-otp"
    | "reset-password-otp"
    | "change-email-otp"
    | "organization-invitation"
    | "delete-account";
  token: string;
};

export type FakeAuthOptions = {
  users?: FakeUserSeed[];
  /** Sign this user in from the start. */
  signedInAs?: string;
  requireEmailVerification?: boolean;
  /** Milliseconds every call waits, to show pending states. */
  latency?: number;
  /**
   * `signedInAs` signed in two days ago, past better-auth's default `freshAge` of a day, so
   * fresh-only calls fail until the user signs in again.
   */
  staleSession?: boolean;
  /** `deleteUser` emails a link instead, like `sendDeleteAccountVerification`. */
  deleteAccountVerification?: boolean;
  /** Email verification sends a code, like email OTP's `overrideDefaultEmailVerification`. */
  emailVerificationOtp?: boolean;
  /**
   * The captcha token the server accepts, like better-auth's captcha plugin: sign in, sign up
   * and password reset fail without it in the `x-captcha-response` header.
   */
  captchaToken?: string;
  /** The sign-in method this "device" used last, like `"github"`. */
  lastLoginMethod?: string;
  /** Organizations, with members by seeded email, for the organization plugin. */
  organizations?: FakeOrganizationSeed[];
  /** The slug of `signedInAs`'s active organization. */
  activeOrganization?: string;
  /** API keys, owned by a seeded user's email or an organization's slug. */
  apiKeys?: FakeApiKeySeed[];
  /** Devices waiting for their code to be entered, for device authorization. */
  devices?: FakeDeviceSeed[];
  /** Only admins create organizations, like `allowUserToCreateOrganization`. */
  onlyAdminsCreateOrganizations?: boolean;
  /** Agents acting for seeded users, and the capabilities the provider offers them. */
  agents?: FakeAgentSeed[];
  capabilities?: FakeCapability[];
  /** Stripe subscriptions, by seeded user email. */
  subscriptions?: FakeSubscriptionSeed[];
};

type WithFetchOptions = { fetchOptions?: { headers?: Record<string, string> } };

/** better-auth's default `session.freshAge`. */
const FRESH_AGE_MS = 24 * 3600 * 1000;

type FakeUser = AdminUser & {
  username?: string | null;
  twoFactorEnabled?: boolean;
  isAnonymous?: boolean;
};
type StoredUser = {
  user: FakeUser;
  password: string | undefined;
  accounts: LinkedAccount[];
  backupCodes: string[];
  passkeys: Passkey[];
};

const ok = <T>(data: T): AuthResult<T> => ({ data, error: null });
const fail = (status: number, code: string, message = code): AuthResult<never> => ({
  data: null,
  error: { status, statusText: String(status), code, message } satisfies AuthErrorShape,
});

export function createFakeAuthClient({
  users: seeds = [],
  signedInAs,
  requireEmailVerification = false,
  latency = 0,
  staleSession = false,
  deleteAccountVerification = false,
  emailVerificationOtp = false,
  captchaToken,
  lastLoginMethod: lastMethodSeed,
  organizations: organizationSeeds,
  activeOrganization,
  apiKeys: apiKeySeeds,
  devices: deviceSeeds,
  onlyAdminsCreateOrganizations = false,
  agents: agentSeeds,
  capabilities: capabilitySeeds,
  subscriptions: subscriptionSeeds,
}: FakeAuthOptions = {}) {
  const users = new Map<string, StoredUser>();
  const sessions: Session[] = [];
  const outbox: SentEmail[] = [];
  let current: Session | undefined;
  // Signed in with a password, waiting for the second factor.
  let pendingTwoFactor: StoredUser | undefined;
  let lastMethod: string | null = lastMethodSeed ?? null;

  const now = () => new Date();
  const id = (): string => crypto.randomUUID();
  const wait = () => new Promise((resolve) => setTimeout(resolve, latency));

  function account(userId: string, providerId: string): LinkedAccount {
    return {
      id: id(),
      providerId,
      accountId: providerId === "credential" ? userId : `${providerId}-${userId}`,
      createdAt: now(),
      updatedAt: now(),
      scopes: [],
    };
  }

  function addUser({
    name,
    email,
    password,
    emailVerified = true,
    image,
    providers = [],
    username,
    twoFactor = false,
    passkeys = [],
    role = "user",
    banned,
  }: FakeUserSeed) {
    const user: FakeUser = {
      id: id(),
      name,
      email,
      emailVerified,
      image: image ?? null,
      username: username ?? null,
      twoFactorEnabled: twoFactor,
      role,
      banned: Boolean(banned),
      banReason: typeof banned === "object" ? (banned.reason ?? null) : null,
      banExpires: typeof banned === "object" ? (banned.expires ?? null) : null,
      createdAt: now(),
      updatedAt: now(),
    };
    const accounts = [
      ...(password ? [account(user.id, "credential")] : []),
      ...providers.map((provider) => account(user.id, provider)),
    ];
    users.set(email, {
      user,
      password,
      accounts,
      backupCodes: twoFactor ? backupCodes() : [],
      passkeys: passkeys.map((name) => passkey(name)),
    });
    return user;
  }

  function passkey(name: string): Passkey {
    return { id: id(), name, deviceType: "multiDevice", backedUp: true, createdAt: now() };
  }

  function backupCodes() {
    return Array.from({ length: 10 }, () => id().slice(0, 10));
  }

  const sixDigits = () => String(Math.floor(Math.random() * 1_000_000)).padStart(6, "0");

  /**
   * A new session on this "device", signed in with `method`. A guest who signs in to a real
   * account is linked to it and deleted, like the anonymous plugin does.
   */
  function begin(user: User, method: string) {
    const guest = currentUser();
    current = startSession(user);
    lastMethod = method;
    if (guest?.user.isAnonymous && guest.user.id !== user.id) deleteStoredUser(guest);
    return current;
  }

  /** Like better-auth's captcha plugin, on the endpoints it guards by default. */
  function captchaFails(input: WithFetchOptions) {
    if (captchaToken === undefined) return undefined;
    const token = input.fetchOptions?.headers?.["x-captcha-response"];
    if (!token) return fail(400, "MISSING_RESPONSE", "Missing CAPTCHA response");
    if (token !== captchaToken)
      return fail(403, "VERIFICATION_FAILED", "Captcha verification failed");
    return undefined;
  }

  function sendVerification(email: string) {
    if (emailVerificationOtp) send(email, "verification-otp", sixDigits());
    else send(email, "verification");
  }

  /** A password sign in: a session, unless two-factor holds it back. */
  function passwordSignIn(stored: StoredUser, method: string): AuthResult<unknown> {
    if (isBanned(stored.user)) {
      return fail(403, "BANNED_USER", "You have been banned from this application");
    }
    if (stored.user.twoFactorEnabled) {
      pendingTwoFactor = stored;
      pendingMethod = method;
      return ok({ twoFactorRedirect: true, twoFactorMethods: ["totp", "otp"] });
    }
    const session = begin(stored.user, method);
    return ok({ user: stored.user, token: session.token, redirect: false });
  }

  let pendingMethod = "email";

  /** Like the admin plugin: a ban that has run out is lifted at the next sign in. */
  function isBanned(user: FakeUser) {
    if (!user.banned) return false;
    if (user.banExpires && user.banExpires.getTime() < Date.now()) {
      user.banned = false;
      user.banReason = null;
      user.banExpires = null;
      return false;
    }
    return true;
  }

  // The admin's own session, while they impersonate someone.
  let impersonator: Session | undefined;

  function verifySecondFactor(valid: (stored: StoredUser) => boolean) {
    return call(() => {
      const stored = pendingTwoFactor ?? currentUser();
      if (!stored) return fail(401, "INVALID_TWO_FACTOR_COOKIE", "Invalid two factor cookie");
      if (!valid(stored)) return fail(401, "INVALID_CODE", "Invalid code");
      if (pendingTwoFactor) {
        pendingTwoFactor = undefined;
        begin(stored.user, pendingMethod);
      } else {
        // Signed in already: the first code turns two-factor on.
        stored.user.twoFactorEnabled = true;
      }
      return ok({ token: current!.token, user: stored.user });
    });
  }

  function signInOrSignUp(email: string, method: string) {
    const stored = users.get(email) ?? (addUser({ name: "", email }), users.get(email)!);
    stored.user.emailVerified = true;
    const session = begin(stored.user, method);
    return ok({ token: session.token, user: stored.user });
  }

  function startSession(user: User, userAgent = navigator.userAgent, startedAt = now()) {
    const session: Session = {
      id: id(),
      token: id(),
      userId: user.id,
      userAgent,
      ipAddress: "127.0.0.1",
      expiresAt: new Date(startedAt.getTime() + 7 * 24 * 3600 * 1000),
      createdAt: startedAt,
      updatedAt: startedAt,
    };
    sessions.push(session);
    return session;
  }

  const currentUser = () =>
    current && [...users.values()].find(({ user }) => user.id === current!.userId);

  function send(to: string, kind: SentEmail["kind"], token = id()) {
    outbox.push({ to, kind, token });
    return token;
  }

  async function call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>> {
    await wait();
    // A copy, as the network would hand back: returning the store's own objects lets a
    // later in-place update reach query data without a new reference, so compiled
    // components that memoize on it never re-render.
    return structuredClone(run());
  }

  function signedIn<T>(run: (stored: StoredUser, session: Session) => AuthResult<T>) {
    return call(() => {
      const stored = currentUser();
      return stored && current ? run(stored, current) : fail(401, "UNAUTHORIZED", "Unauthorized");
    });
  }

  const isFresh = (session: Session) => Date.now() - session.createdAt.getTime() < FRESH_AGE_MS;

  /** Like better-auth's `freshSessionMiddleware`. */
  function freshlySignedIn<T>(run: (stored: StoredUser, session: Session) => AuthResult<T>) {
    return signedIn((stored, session) =>
      isFresh(session)
        ? run(stored, session)
        : fail(403, "SESSION_NOT_FRESH", "Session is not fresh"),
    );
  }

  function deleteStoredUser(stored: StoredUser) {
    users.delete(stored.user.email);
    for (const session of sessions.filter((s) => s.userId === stored.user.id)) {
      sessions.splice(sessions.indexOf(session), 1);
    }
    if (current?.userId === stored.user.id) current = undefined;
  }

  for (const seed of seeds) {
    const user = addUser(seed);
    for (const agent of seed.otherSessions ?? []) startSession(user, agent);
  }
  const organization = createFakeOrganization(
    {
      call,
      me: () => {
        const stored = currentUser();
        return stored && current ? { user: stored.user, session: current } : undefined;
      },
      userByEmail: (email) => users.get(email)?.user,
      userById: (userId) => [...users.values()].find(({ user }) => user.id === userId)?.user,
      sendInvitation: (to, invitationId) => send(to, "organization-invitation", invitationId),
      clearActiveOrganization: (organizationId) => {
        for (const session of sessions as (Session & { activeOrganizationId?: string | null })[]) {
          if (session.activeOrganizationId === organizationId) session.activeOrganizationId = null;
        }
      },
      onlyAdminsCreate: onlyAdminsCreateOrganizations,
    },
    organizationSeeds,
  );
  const admin = createFakeAdmin({
    call,
    me: () => {
      const stored = currentUser();
      return stored && current ? { user: stored.user, session: current } : undefined;
    },
    users: () => [...users.values()].map(({ user }) => user),
    createUser: (input) => addUser({ ...input, emailVerified: true }),
    setPassword: (userId, password) => {
      const stored = [...users.values()].find(({ user }) => user.id === userId)!;
      if (!stored.password) stored.accounts.push(account(userId, "credential"));
      stored.password = password;
    },
    removeUser: (userId) =>
      deleteStoredUser([...users.values()].find(({ user }) => user.id === userId)!),
    revokeSessions: (userId) => {
      for (const session of sessions.filter((s) => s.userId === userId)) {
        sessions.splice(sessions.indexOf(session), 1);
      }
      if (current?.userId === userId) current = undefined;
    },
    impersonate: (userId, adminId) => {
      const stored = [...users.values()].find(({ user }) => user.id === userId)!;
      impersonator = current;
      current = startSession(stored.user);
      (current as AdminSession).impersonatedBy = adminId;
    },
    stopImpersonating: () => {
      if (!current || !(current as AdminSession).impersonatedBy || !impersonator) return false;
      sessions.splice(sessions.indexOf(current), 1);
      current = impersonator;
      impersonator = undefined;
      return true;
    },
  });
  const billing = createFakeBilling(
    { call, me: () => currentUser(), userByEmail: (email) => users.get(email)?.user },
    subscriptionSeeds,
  );
  const agentAuth = createFakeAgentAuth(
    { call, me: () => currentUser(), userByEmail: (email) => users.get(email)?.user },
    agentSeeds,
    capabilitySeeds,
  );
  const device = createFakeDevice({ call, me: () => currentUser() }, deviceSeeds);
  const apiKey = createFakeApiKey(
    {
      call,
      me: () => currentUser(),
      userByEmail: (email) => users.get(email)?.user,
      organizationIdBySlug: organization.idOf,
      access: organization.access,
    },
    apiKeySeeds,
  );

  if (signedInAs) {
    const stored = users.get(signedInAs);
    if (!stored) throw new Error(`createFakeAuthClient: no seeded user ${signedInAs}`);
    current = startSession(
      stored.user,
      undefined,
      staleSession ? new Date(Date.now() - 2 * FRESH_AGE_MS) : undefined,
    );
    if (activeOrganization) organization.activate(current, activeOrganization);
  }

  const client = {
    getSession: () =>
      call(() => {
        const stored = currentUser();
        return ok(stored && current ? { user: { ...stored.user }, session: { ...current } } : null);
      }),
    signIn: {
      email: ({
        email,
        password,
        ...input
      }: WithFetchOptions & {
        email: string;
        password: string;
        rememberMe?: boolean;
        callbackURL?: string;
      }) =>
        call(() => {
          const refused = captchaFails(input);
          if (refused) return refused;
          const stored = users.get(email);
          if (!stored || stored.password !== password) {
            return fail(401, "INVALID_EMAIL_OR_PASSWORD", "Invalid email or password");
          }
          if (requireEmailVerification && !stored.user.emailVerified) {
            sendVerification(email);
            return fail(403, "EMAIL_NOT_VERIFIED", "Email not verified");
          }
          return passwordSignIn(stored, "email");
        }),
      username: ({ username, password }) =>
        call(() => {
          const stored = [...users.values()].find(
            ({ user }) => user.username?.toLowerCase() === username.toLowerCase(),
          );
          if (!stored || stored.password !== password) {
            return fail(401, "INVALID_USERNAME_OR_PASSWORD", "Invalid username or password");
          }
          return passwordSignIn(stored, "username");
        }),
      magicLink: ({ email }) =>
        call(() => {
          send(email, "magic-link");
          return ok({ status: true });
        }),
      emailOtp: ({ email, otp }) =>
        call(() => {
          const sent = outbox.findLast((mail) => mail.to === email && mail.kind === "sign-in-otp");
          if (!sent || sent.token !== otp) return fail(400, "INVALID_OTP", "Invalid OTP");
          outbox.splice(outbox.indexOf(sent), 1);
          return signInOrSignUp(email, "email-otp");
        }),
      passkey: () =>
        call(() => {
          const stored = [...users.values()].find(({ passkeys }) => passkeys.length > 0);
          if (!stored) return fail(400, "PASSKEY_NOT_FOUND", "Passkey not found");
          const session = begin(stored.user, "passkey");
          return ok({ session, user: stored.user });
        }),
      social: ({ provider }) =>
        call(() => {
          const stored = [...users.values()].find(({ accounts }) =>
            accounts.some((linked) => linked.providerId === provider),
          );
          const user =
            stored?.user ??
            addUser({
              name: `${provider} user`,
              email: `${provider}@example.com`,
              providers: [provider],
            });
          const session = begin(user, provider);
          return ok({ redirect: false, token: session.token });
        }),
      anonymous: () =>
        call(() => {
          if (currentUser()?.user.isAnonymous) {
            return fail(400, "ANONYMOUS_USERS_CANNOT_SIGN_IN_AGAIN_ANONYMOUSLY", "Already a guest");
          }
          const user = addUser({ name: "Anonymous", email: `temp-${id()}@guest.example` });
          (user as FakeUser).isAnonymous = true;
          const session = begin(user, "anonymous");
          return ok({ token: session.token, user });
        }),
    },
    signUp: {
      email: ({
        name,
        email,
        password,
        username,
        callbackURL: _callbackURL,
        fetchOptions,
        ...extra
      }: WithFetchOptions & {
        name: string;
        email: string;
        password: string;
        username?: string;
        callbackURL?: string;
        [field: string]: unknown;
      }) =>
        call(() => {
          const refused = captchaFails({ fetchOptions });
          if (refused) return refused;
          if (username && isUsernameTaken(username)) {
            return fail(422, "USERNAME_IS_ALREADY_TAKEN", "Username is already taken");
          }
          if (users.has(email)) {
            return fail(422, "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", "User already exists");
          }
          if (password.length < 8) return fail(400, "PASSWORD_TOO_SHORT", "Password too short");
          const user = addUser({ name, email, password, username, emailVerified: false });
          // Like the server's `user.additionalFields`.
          Object.assign(user, extra);
          if (requireEmailVerification) {
            sendVerification(email);
            return ok({ user, token: null as string | null });
          }
          const session = begin(user, "email");
          return ok({ user, token: session.token });
        }),
    },
    signOut: () =>
      call(() => {
        if (current) sessions.splice(sessions.indexOf(current), 1);
        current = undefined;
        return ok({ success: true });
      }),
    requestPasswordReset: ({
      email,
      ...input
    }: WithFetchOptions & { email: string; redirectTo?: string }) =>
      call(() => {
        const refused = captchaFails(input);
        if (refused) return refused;
        // Like better-auth: the same answer whether or not the account exists.
        if (users.has(email)) send(email, "reset-password");
        return ok({ status: true });
      }),
    resetPassword: ({ newPassword, token }) =>
      call(() => {
        const sent = outbox.find((mail) => mail.token === token && mail.kind === "reset-password");
        const stored = sent && users.get(sent.to);
        if (!stored) return fail(400, "INVALID_TOKEN", "Invalid token");
        stored.password = newPassword;
        outbox.splice(outbox.indexOf(sent), 1);
        return ok({ status: true });
      }),
    sendVerificationEmail: ({ email }) =>
      call(() => {
        const stored = users.get(email);
        if (stored?.user.emailVerified) {
          return fail(400, "EMAIL_ALREADY_VERIFIED", "Email already verified");
        }
        if (stored) send(email, "verification");
        return ok({ status: true });
      }),
    updateUser: (changes) =>
      signedIn(({ user }) => {
        Object.assign(user, changes, { updatedAt: now() });
        return ok({ status: true });
      }),
    changeEmail: ({ newEmail }) =>
      signedIn(({ user }) => {
        if (users.has(newEmail)) {
          return fail(422, "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL", "User already exists");
        }
        send(newEmail, "change-email");
        return ok({ status: true, user });
      }),
    changePassword: ({ currentPassword, newPassword, revokeOtherSessions }) =>
      signedIn((stored, session) => {
        if (stored.password === undefined) {
          return fail(400, "CREDENTIAL_ACCOUNT_NOT_FOUND", "Credential account not found");
        }
        if (stored.password !== currentPassword) {
          return fail(400, "INVALID_PASSWORD", "Invalid password");
        }
        stored.password = newPassword;
        if (revokeOtherSessions) revokeAllBut(session);
        return ok({ token: null, user: stored.user });
      }),
    listSessions: () =>
      freshlySignedIn(({ user }) => ok(sessions.filter((session) => session.userId === user.id))),
    revokeSession: ({ token }) =>
      signedIn(() => {
        const index = sessions.findIndex((session) => session.token === token);
        if (index >= 0) sessions.splice(index, 1);
        if (current?.token === token) current = undefined;
        return ok({ status: true });
      }),
    revokeOtherSessions: () =>
      signedIn((_stored, session) => {
        revokeAllBut(session);
        return ok({ status: true });
      }),
    // Copies, like a real response: a mutated array would look unchanged to TanStack Query.
    listAccounts: () => signedIn(({ accounts }) => ok(accounts.map((linked) => ({ ...linked })))),
    linkSocial: ({ provider }) =>
      signedIn((stored) => {
        if (stored.accounts.some((linked) => linked.providerId === provider)) {
          return fail(400, "SOCIAL_ACCOUNT_ALREADY_LINKED", "Social account already linked");
        }
        stored.accounts.push(account(stored.user.id, provider));
        return ok({ redirect: false, url: "" });
      }),
    unlinkAccount: ({ accountId }) =>
      freshlySignedIn((stored) => {
        if (stored.accounts.length <= 1) {
          return fail(400, "FAILED_TO_UNLINK_LAST_ACCOUNT", "Failed to unlink last account");
        }
        const index = stored.accounts.findIndex((linked) => linked.accountId === accountId);
        if (index < 0) return fail(400, "ACCOUNT_NOT_FOUND", "Account not found");
        stored.accounts.splice(index, 1);
        return ok({ status: true });
      }),
    deleteUser: ({ password }: { password?: string; callbackURL?: string; token?: string }) =>
      signedIn((stored, session) => {
        if (password !== undefined) {
          if (stored.password === undefined) {
            return fail(400, "CREDENTIAL_ACCOUNT_NOT_FOUND", "Credential account not found");
          }
          if (stored.password !== password) {
            return fail(400, "INVALID_PASSWORD", "Invalid password");
          }
        }
        if (deleteAccountVerification) {
          send(stored.user.email, "delete-account");
          return ok({ success: true, message: "Verification email sent" });
        }
        if (password === undefined && !isFresh(session)) {
          return fail(
            400,
            "SESSION_EXPIRED",
            "Session expired. Re-authenticate to perform this action.",
          );
        }
        deleteStoredUser(stored);
        return ok({ success: true, message: "User deleted" });
      }),
    isUsernameAvailable: ({ username }) =>
      call(() => ok({ available: !isUsernameTaken(username) })),
    emailOtp: {
      sendVerificationOtp: ({ email, type }) =>
        call(() => {
          const kinds = {
            "sign-in": "sign-in-otp",
            "email-verification": "verification-otp",
            "forget-password": "reset-password-otp",
            "change-email": "change-email-otp",
          } as const;
          send(email, kinds[type], sixDigits());
          return ok({ success: true });
        }),
      verifyEmail: ({ email, otp }) =>
        call(() => {
          if (!takeCode(email, "verification-otp", otp)) {
            return fail(400, "INVALID_OTP", "Invalid OTP");
          }
          const stored = users.get(email);
          if (!stored) return fail(400, "USER_NOT_FOUND", "User not found");
          stored.user.emailVerified = true;
          return ok({ status: true, token: null, user: stored.user });
        }),
      requestPasswordReset: ({ email }) =>
        call(() => {
          if (users.has(email)) send(email, "reset-password-otp", sixDigits());
          return ok({ success: true });
        }),
      resetPassword: ({ email, otp, password }) =>
        call(() => {
          if (password.length < 8) return fail(400, "PASSWORD_TOO_SHORT", "Password too short");
          const stored = users.get(email);
          if (!stored || !takeCode(email, "reset-password-otp", otp)) {
            return fail(400, "INVALID_OTP", "Invalid OTP");
          }
          stored.password = password;
          return ok({ success: true });
        }),
      requestEmailChange: ({ newEmail }) =>
        signedIn(() => {
          // Like better-auth: no code for a taken address, and the same answer.
          if (!users.has(newEmail)) send(newEmail, "change-email-otp", sixDigits());
          return ok({ success: true });
        }),
      changeEmail: ({ newEmail, otp }) =>
        signedIn((stored) => {
          if (!takeCode(newEmail, "change-email-otp", otp)) {
            return fail(400, "INVALID_OTP", "Invalid OTP");
          }
          users.delete(stored.user.email);
          stored.user.email = newEmail;
          stored.user.emailVerified = true;
          users.set(newEmail, stored);
          return ok({ success: true });
        }),
    },
    getLastUsedLoginMethod: () => lastMethod,
    organization: organization.api,
    adminOrganization: organization.adminApi,
    apiKey: apiKey.api,
    admin,
    device: device.device,
    ...agentAuth.api,
    subscription: billing.api,
    multiSession: {
      listDeviceSessions: () =>
        signedIn(() => {
          const seen = new Set<string>();
          const accounts = sessions
            .filter((session) => session.userAgent === navigator.userAgent)
            .toReversed()
            .filter((session) => !seen.has(session.userId) && seen.add(session.userId))
            .flatMap((session) => {
              const stored = [...users.values()].find(({ user }) => user.id === session.userId);
              return stored ? [{ session: { ...session }, user: { ...stored.user } }] : [];
            });
          return ok(accounts);
        }),
      setActive: ({ sessionToken }) =>
        call(() => {
          const session = sessions.find((s) => s.token === sessionToken);
          if (!session) return fail(401, "INVALID_SESSION_TOKEN", "Invalid session token");
          current = session;
          return ok({ status: true });
        }),
      revoke: ({ sessionToken }) =>
        call(() => {
          const index = sessions.findIndex((s) => s.token === sessionToken);
          if (index < 0) return fail(401, "INVALID_SESSION_TOKEN", "Invalid session token");
          sessions.splice(index, 1);
          if (current?.token === sessionToken) {
            current = sessions.find((s) => s.userAgent === navigator.userAgent);
          }
          return ok({ status: true });
        }),
    },
    passkey: {
      addPasskey: ({ name }: { name?: string } = {}) =>
        signedIn((stored) => {
          const added = passkey(name ?? "Passkey");
          stored.passkeys.push(added);
          return ok(added);
        }),
      listUserPasskeys: () =>
        signedIn(({ passkeys }) => ok(passkeys.map((registered) => ({ ...registered })))),
      updatePasskey: ({ id: passkeyId, name }) =>
        signedIn((stored) => {
          const found = stored.passkeys.find((registered) => registered.id === passkeyId);
          if (!found) return fail(404, "PASSKEY_NOT_FOUND", "Passkey not found");
          found.name = name;
          return ok({ passkey: { ...found } });
        }),
      deletePasskey: ({ id: passkeyId }) =>
        signedIn((stored) => {
          stored.passkeys = stored.passkeys.filter((registered) => registered.id !== passkeyId);
          return ok({ status: true });
        }),
    },
    twoFactor: {
      enable: ({ password }) =>
        signedIn((stored) => {
          if (stored.password !== password)
            return fail(400, "INVALID_PASSWORD", "Invalid password");
          stored.backupCodes = backupCodes();
          return ok({
            method: "totp" as const,
            totpURI: `otpauth://totp/Fake:${encodeURIComponent(stored.user.email)}?secret=JBSWY3DPEHPK3PXP&issuer=Fake`,
            backupCodes: [...stored.backupCodes],
          });
        }),
      disable: ({ password }) =>
        signedIn((stored) => {
          if (stored.password !== password)
            return fail(400, "INVALID_PASSWORD", "Invalid password");
          stored.user.twoFactorEnabled = false;
          return ok({ status: true });
        }),
      verifyTotp: ({ code }) => verifySecondFactor(() => code === FAKE_TOTP_CODE),
      sendOtp: () =>
        call(() => {
          const stored = pendingTwoFactor ?? currentUser();
          if (!stored) return fail(401, "INVALID_TWO_FACTOR_COOKIE", "Invalid two factor cookie");
          send(stored.user.email, "two-factor-otp", sixDigits());
          return ok({ status: true });
        }),
      verifyOtp: ({ code }) =>
        verifySecondFactor(
          (stored) =>
            outbox.findLast(
              (mail) => mail.to === stored.user.email && mail.kind === "two-factor-otp",
            )?.token === code,
        ),
      verifyBackupCode: ({ code }) =>
        verifySecondFactor((stored) => {
          const index = stored.backupCodes.indexOf(code);
          if (index >= 0) stored.backupCodes.splice(index, 1);
          return index >= 0;
        }),
      generateBackupCodes: ({ password }) =>
        signedIn((stored) => {
          if (stored.password !== password)
            return fail(400, "INVALID_PASSWORD", "Invalid password");
          stored.backupCodes = backupCodes();
          return ok({ status: true, backupCodes: [...stored.backupCodes] });
        }),
    },
  } satisfies AuthClient &
    OrganizationTeamsClient &
    OrganizationRolesClient &
    AnonymousClient &
    LastLoginMethodClient &
    MultiSessionClient &
    MagicLinkClient &
    EmailOTPClient &
    UsernameClient &
    PasskeyClient &
    TwoFactorClient &
    ApiKeyClient &
    AdminClient &
    AdminOrganizationClient &
    DeviceAuthorizationClient &
    AgentAuthClient &
    BillingClient;

  /** Uses up the latest `kind` code mailed to `email`, if it's `otp`. */
  function takeCode(email: string, kind: SentEmail["kind"], otp: string) {
    const sent = outbox.findLast((mail) => mail.to === email && mail.kind === kind);
    if (!sent || sent.token !== otp) return false;
    outbox.splice(outbox.indexOf(sent), 1);
    return true;
  }

  function isUsernameTaken(username: string) {
    return [...users.values()].some(
      ({ user }) => user.username?.toLowerCase() === username.toLowerCase(),
    );
  }

  function revokeAllBut(keep: Session) {
    for (const session of sessions.filter((s) => s.userId === keep.userId && s !== keep)) {
      sessions.splice(sessions.indexOf(session), 1);
    }
  }

  return Object.assign(client, {
    /** Every email the fake has "sent", newest last. */
    outbox,
    /** Marks a user's email as verified, like following the verification link. */
    verifyEmail(email: string) {
      const stored = users.get(email);
      if (stored) stored.user.emailVerified = true;
    },
    /** The latest token mailed to `email`, to follow a reset or verification link. */
    lastToken(email: string, kind?: SentEmail["kind"]) {
      return outbox.findLast((mail) => mail.to === email && (!kind || mail.kind === kind))?.token;
    },
    /** A user's unused backup codes. */
    backupCodes(email: string) {
      return [...(users.get(email)?.backupCodes ?? [])];
    },
    /** An organization's members, by email and role. */
    membersOf: organization.membersOf,
    hasOrganization: organization.hasOrganization,
    teamsOf: organization.teamsOf,
    teamMembersOf: organization.teamMembersOf,
    keyNamesOf: apiKey.keyNamesOf,
    deviceStatusOf: device.deviceStatusOf,
    agentIdOf: agentAuth.agentIdOf,
    grantsOf: agentAuth.grantsOf,
    planOf: billing.planOf,
    portalVisits: billing.portalVisits,
    /** Whether an account with this email exists, like after deleting it. */
    hasUser(email: string) {
      return users.has(email);
    },
    /** Follows a delete-account link: deletes the account it was sent for. */
    openDeleteLink(token: string) {
      const sent = outbox.find((mail) => mail.token === token && mail.kind === "delete-account");
      const stored = sent && users.get(sent.to);
      if (sent) outbox.splice(outbox.indexOf(sent), 1);
      if (stored) deleteStoredUser(stored);
      return Boolean(stored);
    },
    /** Follows a magic link: signs in, signing up first if the address is new. */
    openMagicLink(token: string) {
      const sent = outbox.find((mail) => mail.token === token && mail.kind === "magic-link");
      if (sent) {
        outbox.splice(outbox.indexOf(sent), 1);
        signInOrSignUp(sent.to, "magic-link");
      }
      return Boolean(sent);
    },
  });
}

export type FakeAuthClient = ReturnType<typeof createFakeAuthClient>;
