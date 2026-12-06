import { organizationPlugin } from "@xmlking/ui/components/auth/organization/organization";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const mary = { name: "Mary Somerville", email: "mary@example.com", password: "connexion-1834" };

/**
 * Ada owns Analytical Engines, with Grace and Mary as members. Change a role, invite someone,
 * add a team or a custom role, or switch organization from the user menu.
 */
export default function OrganizationDemo() {
  return (
    <AuthDemo
      fake={{
        users: [ada, grace, mary],
        signedInAs: ada.email,
        organizations: [
          {
            name: "Analytical Engines",
            slug: "engines",
            members: [
              { email: ada.email, role: "owner" },
              { email: grace.email, role: "admin" },
              { email: mary.email, role: "member" },
            ],
            invitations: [{ email: "charles@example.com", role: "member", inviter: ada.email }],
            teams: [{ name: "Research", members: [ada.email, mary.email] }],
          },
          { name: "Compilers", slug: "compilers", members: [{ email: ada.email, role: "member" }] },
        ],
        activeOrganization: "engines",
      }}
      path="/settings/organization"
      plugins={(client) => [organizationPlugin(client, { teams: true, roles: true })]}
    />
  );
}
