import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { apiKeyPlugin } from "@/registry/ui-sdk/components/auth/api-key/api-key";
import { organizationPlugin } from "@/registry/ui-sdk/components/auth/organization/organization";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const toasts = () => page.getByRole("region", { name: "Notifications" });
const dialog = () => page.getByRole("dialog");
const confirmDialog = () => page.getByRole("alertdialog");

const engines = {
  name: "Analytical Engines",
  slug: "engines",
  members: [
    { email: ada.email, role: "owner" },
    { email: grace.email, role: "member" },
  ],
};

describe("apiKeyPlugin", () => {
  it("creates a key and shows its secret once", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [apiKeyPlugin(fake)],
    });
    await expect.element(screen.getByText("No API keys yet.")).toBeVisible();
    await screen.getByRole("button", { name: "Create API key" }).click();
    await dialog().getByRole("button", { name: "Create key" }).click();
    await expect.element(dialog().getByText("Give it a name.")).toBeVisible();

    await dialog().getByLabelText("Name").fill("Deploy script");
    await dialog().getByRole("button", { name: "Create key" }).click();
    const secret = page.getByRole("dialog", { name: "Copy your API key" });
    const field = secret.getByRole("textbox", { name: "API key" });
    await expect.element(field).toBeVisible();
    expect((field.element() as HTMLInputElement).value).toMatch(/^ak_\w{32}$/);
    await secret.getByRole("button", { name: "Done" }).click();
    await expect.element(secret).not.toBeInTheDocument();

    const keys = screen.getByRole("list", { name: "API keys" });
    await expect.element(keys.getByText("Deploy script")).toBeVisible();
    await expect.element(keys.getByText(/^Expires /)).toBeVisible();
    expect(fake.keyNamesOf(ada.email)).toEqual(["Deploy script"]);
  });

  it("creates a key that never expires", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [apiKeyPlugin(fake, { expiresIn: [null, 30] })],
    });
    await screen.getByRole("button", { name: "Create API key" }).click();
    await dialog().getByLabelText("Name").fill("CI");
    await dialog().getByRole("button", { name: "Create key" }).click();
    await page
      .getByRole("dialog", { name: "Copy your API key" })
      .getByRole("button", { name: "Done" })
      .click();
    await expect
      .element(screen.getByRole("list", { name: "API keys" }).getByText("Never expires"))
      .toBeVisible();
  });

  it("renames and disables a key, then deletes it", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      apiKeys: [{ name: "Old laptop", owner: ada.email }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [apiKeyPlugin(fake)],
    });
    const keys = screen.getByRole("list", { name: "API keys" });
    await keys.getByRole("button", { name: "Edit Old laptop" }).click();
    await dialog().getByLabelText("Name").fill("Spare laptop");
    await dialog().getByRole("checkbox", { name: "Enabled" }).click();
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Saved Spare laptop.")).toBeVisible();
    await expect.element(keys.getByText("Disabled")).toBeVisible();

    await keys.getByRole("button", { name: "Delete Spare laptop" }).click();
    await confirmDialog().getByRole("button", { name: "Delete" }).click();
    await expect.element(toasts().getByText("Deleted Spare laptop.")).toBeVisible();
    await expect.element(screen.getByText("No API keys yet.")).toBeVisible();
    expect(fake.keyNamesOf(ada.email)).toEqual([]);
  });

  it("marks expired keys", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      apiKeys: [{ name: "Trial", owner: ada.email, expiresAt: new Date(Date.now() - 1000) }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [apiKeyPlugin(fake)],
    });
    await expect
      .element(screen.getByRole("list", { name: "API keys" }).getByText("Expired"))
      .toBeVisible();
  });

  it("manages the organization's keys on its Organization tab, apart from the user's", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines],
      activeOrganization: "engines",
      apiKeys: [
        { name: "Mine", owner: ada.email },
        { name: "Billing sync", owner: "engines" },
      ],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake), apiKeyPlugin(fake, { organization: true })],
    });
    const keys = screen.getByRole("list", { name: "Organization API keys" });
    await expect.element(keys.getByText("Billing sync")).toBeVisible();
    await expect.element(keys.getByText("Mine")).not.toBeInTheDocument();

    await screen.getByRole("button", { name: "Create API key" }).click();
    await dialog().getByLabelText("Name").fill("Webhooks");
    await dialog().getByRole("button", { name: "Create key" }).click();
    await page
      .getByRole("dialog", { name: "Copy your API key" })
      .getByRole("button", { name: "Done" })
      .click();
    await expect.element(keys.getByText("Webhooks")).toBeVisible();
    expect(fake.keyNamesOf("engines")).toEqual(["Billing sync", "Webhooks"]);
    expect(fake.keyNamesOf(ada.email)).toEqual(["Mine"]);
  });

  it("hides the organization's keys from members whose role can't read them", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [engines],
      activeOrganization: "engines",
      apiKeys: [{ name: "Billing sync", owner: "engines" }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake), apiKeyPlugin(fake, { organization: true })],
    });
    await expect.element(screen.getByRole("heading", { name: "Members" })).toBeVisible();
    await expect
      .element(screen.getByRole("heading", { name: "Organization API keys" }))
      .not.toBeInTheDocument();
  });
});
