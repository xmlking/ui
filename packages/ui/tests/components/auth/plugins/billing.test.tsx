import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { type BillingPlan, billingPlugin } from "@/registry/ui-sdk/components/auth/billing/billing";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

const plans: BillingPlan[] = [
  {
    name: "starter",
    title: "Starter",
    prices: { month: 900, year: 9000 },
    features: ["3 projects"],
  },
  {
    name: "pro",
    title: "Pro",
    prices: { month: 2900, year: 29000 },
    features: ["Unlimited projects", "Priority support"],
    highlighted: true,
  },
];

describe("billingPlugin", () => {
  it("subscribes to a plan, monthly or yearly", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/billing",
      fake,
      plugins: [billingPlugin(fake, { plans })],
    });
    await expect.element(screen.getByText("You're on the free plan.")).toBeVisible();
    const list = screen.getByRole("list", { name: "Plans" });
    await expect.element(list.getByText("$29")).toBeVisible();
    await screen.getByRole("button", { name: "Yearly" }).click();
    await expect.element(list.getByText("$290")).toBeVisible();
    await list.getByRole("button", { name: "Choose Pro" }).click();
    await expect.element(list.getByRole("button", { name: "Current plan" })).toBeDisabled();
    expect(fake.planOf(ada.email)).toEqual({ plan: "pro", interval: "year", ending: false });
    await expect.element(screen.getByText(/^Renews /)).toBeVisible();
  });

  it("switches plans", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      subscriptions: [{ owner: ada.email, plan: "starter" }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/billing",
      fake,
      plugins: [billingPlugin(fake, { plans })],
    });
    const list = screen.getByRole("list", { name: "Plans" });
    await list.getByRole("button", { name: "Switch to Pro" }).click();
    await expect.element(list.getByRole("button", { name: "Current plan" })).toBeDisabled();
    await expect.element(list.getByRole("button", { name: "Switch to Starter" })).toBeVisible();
    expect(fake.planOf(ada.email)?.plan).toBe("pro");
  });

  it("cancels at the period's end, then keeps the plan", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      subscriptions: [{ owner: ada.email, plan: "pro" }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/billing",
      fake,
      plugins: [billingPlugin(fake, { plans })],
    });
    await expect.element(screen.getByText(/^Renews /)).toBeVisible();
    await screen.getByRole("button", { name: "Cancel plan" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Cancel plan" }).click();
    await expect.element(screen.getByText(/^Ends /)).toBeVisible();
    expect(fake.planOf(ada.email)?.ending).toBe(true);

    await screen.getByRole("button", { name: "Keep Pro" }).click();
    await expect.element(toasts().getByText("Your Pro plan continues.")).toBeVisible();
    await expect.element(screen.getByText(/^Renews /)).toBeVisible();
  });

  it("opens Stripe's billing portal", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      subscriptions: [{ owner: ada.email, plan: "pro" }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/billing",
      fake,
      plugins: [billingPlugin(fake, { plans })],
    });
    await screen.getByRole("button", { name: "Manage billing" }).click();
    await expect.poll(() => fake.portalVisits()).toEqual([ada.email]);
  });

  it("says so when the server has no Stripe plugin", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const missing = {
      ...fake,
      subscription: {
        ...fake.subscription,
        list: async () => ({
          data: null,
          error: { status: 404, statusText: "Not Found" },
        }),
      },
    } as typeof fake;
    const { screen } = await renderWithAuth(null, {
      path: "/settings/billing",
      fake: missing,
      plugins: [billingPlugin(missing, { plans })],
    });
    await expect
      .element(screen.getByText("Billing isn't set up on this server yet."))
      .toBeVisible();
  });
});
