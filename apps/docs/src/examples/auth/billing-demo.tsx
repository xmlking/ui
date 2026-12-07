import { billingPlugin } from "@xmlking/ui/components/auth/billing/billing";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** Ada is on Starter. Switch to Pro, try yearly, or cancel and keep the plan. */
export default function BillingDemo() {
  return (
    <AuthDemo
      fake={{
        users: [ada],
        signedInAs: ada.email,
        subscriptions: [{ owner: ada.email, plan: "starter" }],
      }}
      path="/settings/billing"
      plugins={(client) => [
        billingPlugin(client, {
          plans: [
            {
              name: "starter",
              title: "Starter",
              description: "For trying things out.",
              prices: { month: 900, year: 9000 },
              features: ["3 projects", "Email support"],
            },
            {
              name: "pro",
              title: "Pro",
              description: "For teams that ship.",
              prices: { month: 2900, year: 29000 },
              features: ["Unlimited projects", "Priority support", "SSO"],
              highlighted: true,
            },
          ],
        }),
      ]}
    />
  );
}
