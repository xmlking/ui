import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** An API key, without its secret: `start` is its first characters, to tell keys apart. */
export type ApiKey = {
  id: string;
  configId: string;
  name: string | null;
  start: string | null;
  prefix: string | null;
  referenceId: string;
  enabled: boolean;
  expiresAt: Date | null;
  lastRequest: Date | null;
  createdAt: Date;
};

/** A better-auth client with `apiKeyClient()` from @better-auth/api-key/client. */
export type ApiKeyClient = AuthClient & {
  apiKey: {
    /** `key` is the secret, answered only now. `expiresIn` is in seconds; `null` never expires. */
    create: AuthCall<
      { name?: string; expiresIn?: number | null; organizationId?: string; configId?: string },
      ApiKey & { key: string }
    >;
    update: AuthCall<{ keyId: string; name?: string; enabled?: boolean; configId?: string }>;
    delete: AuthCall<{ keyId: string; configId?: string }>;
    /** An organization's keys with `organizationId`, else the user's own. */
    list: AuthCall<
      { query?: { organizationId?: string; configId?: string } } | undefined,
      { apiKeys: ApiKey[]; total: number }
    >;
  };
};
