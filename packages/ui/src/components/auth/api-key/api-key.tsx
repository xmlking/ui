import type { ApiKeyClient } from "@/registry/ui-sdk/components/auth/api-key/api-key-client";
import {
  ApiKeysCard,
  type ApiKeyCardOptions,
} from "@/registry/ui-sdk/components/auth/api-key/api-keys-card";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";

export type ApiKeyOptions = ApiKeyCardOptions & {
  /**
   * Organization keys too, on the organization plugin's Organization tab. The server needs a
   * second configuration with `references: "organization"`; pass its `configId`, which
   * defaults to `"organization"`.
   */
  organization?: boolean | { configId?: string };
};

/**
 * API keys, for @better-auth/api-key: an API keys card on the security tab to create (the
 * secret is shown once), rename, disable and delete keys, and with `organization`, one for the
 * active organization's keys. Pass the client created with `apiKeyClient()` from
 * @better-auth/api-key/client.
 */
export function apiKeyPlugin(client: ApiKeyClient, options: ApiKeyOptions = {}) {
  const { organization, ...card } = options;
  const organizationConfig =
    typeof organization === "object" ? (organization.configId ?? "organization") : "organization";
  return defineAuthPlugin({
    id: "api-key",
    settings: [
      { tab: "security", component: () => <ApiKeysCard client={client} options={card} /> },
    ],
    organizationCards: organization
      ? [
          ({ organizationId }) => (
            <ApiKeysCard
              client={client}
              options={{ ...card, configId: organizationConfig }}
              organizationId={organizationId}
            />
          ),
        ]
      : [],
  });
}
