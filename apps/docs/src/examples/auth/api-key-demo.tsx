import { apiKeyPlugin } from "@xmlking/ui/components/auth/api-key/api-key";
import { organizationPlugin } from "@xmlking/ui/components/auth/organization/organization";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/**
 * Ada has two API keys, one of them disabled. Create one to see its secret once, or open
 * Settings, Organization for Analytical Engines' keys.
 */
export default function ApiKeyDemo() {
  return (
    <AuthDemo
      fake={{
        users: [ada],
        signedInAs: ada.email,
        organizations: [
          {
            name: "Analytical Engines",
            slug: "engines",
            members: [{ email: ada.email, role: "owner" }],
          },
        ],
        activeOrganization: "engines",
        apiKeys: [
          { name: "Deploy script", owner: ada.email },
          { name: "Old laptop", owner: ada.email, enabled: false },
          { name: "Billing sync", owner: "engines" },
        ],
      }}
      path="/settings/security"
      plugins={(client) => [
        organizationPlugin(client),
        apiKeyPlugin(client, { organization: true }),
      ]}
    />
  );
}
