import { adminPlugin } from "@xmlking/ui/components/auth/admin/admin";
import { adminOrganizationPlugin } from "@xmlking/ui/components/auth/admin/admin-organizations";
import { organizationPlugin } from "@xmlking/ui/components/auth/organization/organization";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  role: "admin",
};
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const mary = { name: "Mary Somerville", email: "mary@example.com", password: "connexion-1834" };

/**
 * Ada is an admin, and in none of these organizations. Create one for grace@example.com, edit
 * one, or delete one by typing its name.
 */
export default function AdminOrganizationDemo() {
  return (
    <AuthDemo
      fake={{
        users: [ada, grace, mary],
        signedInAs: ada.email,
        onlyAdminsCreateOrganizations: true,
        organizations: [
          {
            name: "Analytical Engines",
            slug: "engines",
            members: [
              { email: grace.email, role: "owner" },
              { email: mary.email, role: "member" },
            ],
          },
          {
            name: "Compilers",
            slug: "compilers",
            members: [{ email: grace.email, role: "owner" }],
          },
        ],
      }}
      path="/settings/admin?section=organizations"
      plugins={(client) => [
        organizationPlugin(client),
        adminPlugin(client),
        adminOrganizationPlugin(client),
      ]}
    />
  );
}
