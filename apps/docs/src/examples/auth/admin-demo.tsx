import { adminPlugin, ImpersonationBanner } from "@xmlking/ui/components/auth/admin/admin";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  role: "admin",
};
const people = [
  { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" },
  { name: "Mary Somerville", email: "mary@example.com", password: "connexion-1834" },
  {
    name: "Charles Babbage",
    email: "charles@example.com",
    password: "difference-engine",
    banned: { reason: "Spam" },
  },
];

/**
 * Ada is an admin. Open a user's menu to change their role, ban them or sign in as them; the
 * banner, or the user menu, stops impersonating.
 */
export default function AdminDemo() {
  return (
    <AuthDemo
      fake={{ users: [ada, ...people], signedInAs: ada.email }}
      header={(client) => <ImpersonationBanner className="rounded-md" client={client} />}
      path="/settings/admin"
      plugins={(client) => [adminPlugin(client)]}
    />
  );
}
