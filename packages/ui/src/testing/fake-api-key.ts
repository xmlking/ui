import type {
  ApiKey,
  ApiKeyClient,
} from "@/registry/ui-sdk/components/auth/api-key/api-key-client";
import type { AuthErrorShape, AuthResult, User } from "@/registry/ui-sdk/lib/auth/auth-client";
import type { Permissions } from "@/registry/ui-sdk/components/auth/organization/organization-client";

/** An API key to seed the fake with, owned by a user's email or an organization's slug. */
export type FakeApiKeySeed = {
  name: string;
  owner: string;
  enabled?: boolean;
  expiresAt?: Date | null;
};

type Context = {
  call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>>;
  me(): { user: User } | undefined;
  userByEmail(email: string): User | undefined;
  organizationIdBySlug(slug: string): string | undefined;
  access(
    userId: string,
    organizationId: string,
    permissions: Permissions,
  ): "allowed" | "forbidden" | "not-member";
};

const ok = <T>(data: T): AuthResult<T> => ({ data, error: null });
const fail = (status: number, code: string): AuthResult<never> => ({
  data: null,
  error: { status, statusText: String(status), code, message: code } satisfies AuthErrorShape,
});

const DAY = 24 * 3600;

/**
 * better-auth's API key plugin with its defaults (names of 1 to 32 characters, expiry of 1 to
 * 365 days), and a second configuration, `organizationConfig`, for organization-owned keys.
 */
export function createFakeApiKey(
  context: Context,
  seeds: FakeApiKeySeed[] = [],
  organizationConfig = "organization",
) {
  const keys: (ApiKey & { references: "user" | "organization" })[] = [];

  function add(
    name: string | null,
    referenceId: string,
    references: "user" | "organization",
    expiresAt: Date | null,
    enabled = true,
  ) {
    const key = `ak_${crypto.randomUUID().replaceAll("-", "")}`;
    const record = {
      id: crypto.randomUUID(),
      configId: references === "organization" ? organizationConfig : "default",
      name,
      start: key.slice(0, 6),
      prefix: null,
      referenceId,
      references,
      enabled,
      expiresAt,
      lastRequest: null,
      createdAt: new Date(),
    };
    keys.push(record);
    return { record, key };
  }

  for (const seed of seeds) {
    const userId = context.userByEmail(seed.owner)?.id;
    const organizationId = userId ? undefined : context.organizationIdBySlug(seed.owner);
    add(
      seed.name,
      (userId ?? organizationId)!,
      userId ? "user" : "organization",
      seed.expiresAt ?? null,
      seed.enabled,
    );
  }

  const strip = ({ references: _references, ...key }: (typeof keys)[number]): ApiKey => ({
    ...key,
  });

  function signedIn<T>(run: (user: User) => AuthResult<T>) {
    return context.call(() => {
      const me = context.me();
      return me ? run(me.user) : fail(401, "UNAUTHORIZED_SESSION");
    });
  }

  function checkOrganization(userId: string, organizationId: string, action: string) {
    const access = context.access(userId, organizationId, { apiKey: [action] });
    if (access === "not-member") return fail(403, "USER_NOT_MEMBER_OF_ORGANIZATION");
    if (access === "forbidden") return fail(403, "INSUFFICIENT_API_KEY_PERMISSIONS");
    return undefined;
  }

  /** The key, if this user may `action` it: their own, or their organization's. */
  function owned(user: User, keyId: string, action: string) {
    const key = keys.find((k) => k.id === keyId);
    if (!key) return fail(404, "KEY_NOT_FOUND");
    if (key.references === "organization") {
      return checkOrganization(user.id, key.referenceId, action) ?? key;
    }
    return key.referenceId === user.id ? key : fail(404, "KEY_NOT_FOUND");
  }

  const api: ApiKeyClient["apiKey"] = {
    create: ({ name, expiresIn, organizationId, configId }) =>
      signedIn((user) => {
        const references = configId === organizationConfig ? "organization" : "user";
        if (references === "organization") {
          if (!organizationId) return fail(400, "ORGANIZATION_ID_REQUIRED");
          const denied = checkOrganization(user.id, organizationId, "create");
          if (denied) return denied;
        }
        if (expiresIn) {
          if (expiresIn / DAY < 1) return fail(400, "EXPIRES_IN_IS_TOO_SMALL");
          if (expiresIn / DAY > 365) return fail(400, "EXPIRES_IN_IS_TOO_LARGE");
        }
        if (name !== undefined && (name.length < 1 || name.length > 32)) {
          return fail(400, "INVALID_NAME_LENGTH");
        }
        const { record, key } = add(
          name ?? null,
          references === "organization" ? organizationId! : user.id,
          references,
          expiresIn ? new Date(Date.now() + expiresIn * 1000) : null,
        );
        return ok({ ...strip(record), key });
      }),
    update: ({ keyId, name, enabled }) =>
      signedIn((user) => {
        const key = owned(user, keyId, "update");
        if ("error" in key) return key;
        if (name !== undefined && (name.length < 1 || name.length > 32)) {
          return fail(400, "INVALID_NAME_LENGTH");
        }
        if (name !== undefined) key.name = name;
        if (enabled !== undefined) key.enabled = enabled;
        return ok(strip(key));
      }),
    delete: ({ keyId }) =>
      signedIn((user) => {
        const key = owned(user, keyId, "delete");
        if ("error" in key) return key;
        keys.splice(keys.indexOf(key), 1);
        return ok({ success: true });
      }),
    list: (input) =>
      signedIn((user) => {
        const organizationId = input?.query?.organizationId;
        if (organizationId) {
          const denied = checkOrganization(user.id, organizationId, "read");
          if (denied) return denied;
        }
        const apiKeys = keys
          .filter((k) =>
            organizationId
              ? k.references === "organization" && k.referenceId === organizationId
              : k.references === "user" && k.referenceId === user.id,
          )
          .map(strip);
        return ok({ apiKeys, total: apiKeys.length });
      }),
  };

  return {
    api,
    /** The names of the keys a user's email or an organization's slug owns. */
    keyNamesOf: (owner: string) => {
      const referenceId = context.userByEmail(owner)?.id ?? context.organizationIdBySlug(owner);
      return keys.filter((k) => k.referenceId === referenceId).map((k) => k.name);
    },
  };
}
