import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { adminPlugin } from "@/registry/ui-sdk/components/auth/admin/admin";
import { adminOrganizationPlugin } from "@/registry/ui-sdk/components/auth/admin/admin-organizations";
import { organizationPlugin } from "@/registry/ui-sdk/components/auth/organization/organization";
import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  role: "admin",
};
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const toasts = () => page.getByRole("region", { name: "Notifications" });
const dialog = () => page.getByRole("dialog");
const confirmDialog = () => page.getByRole("alertdialog");
const table = () => page.getByRole("table", { name: "Organizations" });
const row = (name: string) => table().getByRole("row").filter({ hasText: name });

// Ada, the admin, isn't in either organization.
const fakeWith = (extra: object = {}) =>
  createFakeAuthClient({
    users: [ada, grace],
    signedInAs: ada.email,
    organizations: [
      {
        name: "Analytical Engines",
        slug: "engines",
        members: [{ email: grace.email, role: "owner" }],
      },
      { name: "Compilers", slug: "compilers", members: [{ email: grace.email, role: "owner" }] },
    ],
    ...extra,
  });

const plugins = (fake: ReturnType<typeof createFakeAuthClient>) => [
  organizationPlugin(fake),
  adminPlugin(fake),
  adminOrganizationPlugin(fake),
];

describe("adminOrganizationPlugin", () => {
  it("adds an Organizations page next to Users, listing every organization", async () => {
    const fake = fakeWith();
    const { screen, search } = await renderWithAuth(null, {
      path: "/settings/admin",
      fake,
      plugins: plugins(fake),
    });
    await expect.element(screen.getByRole("table", { name: "Users" })).toBeVisible();
    // Not the settings tab of the same name: the Admin tab's own.
    await screen
      .getByRole("tablist", { name: "Admin" })
      .getByRole("tab", { name: "Organizations" })
      .click();
    await expect.poll(search).toBe("?section=organizations");
    await expect.element(row("Analytical Engines").getByText("engines")).toBeVisible();
    await expect.element(row("Compilers")).toBeVisible();
    await expect.element(row("Analytical Engines").getByRole("cell", { name: "1" })).toBeVisible();

    await screen.getByRole("searchbox", { name: "Search organizations" }).fill("comp");
    await expect.element(row("Analytical Engines")).not.toBeInTheDocument();
    await expect.element(row("Compilers")).toBeVisible();
  });

  it("creates an organization for an owner by email, without joining it", async () => {
    const fake = fakeWith();
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
    });
    await screen.getByRole("button", { name: "Create organization" }).click();
    await dialog().getByLabelText("Name").fill("Difference Engines");
    await expect.element(dialog().getByLabelText("URL slug")).toHaveValue("difference-engines");
    await dialog().getByLabelText("Owner's email").fill("nobody@example.com");
    await dialog().getByRole("button", { name: "Create organization" }).click();
    await expect
      .element(dialog().getByText("No account has that email. They need to sign up first."))
      .toBeVisible();

    await dialog().getByLabelText("Owner's email").fill(grace.email);
    await dialog().getByRole("button", { name: "Create organization" }).click();
    await expect
      .element(toasts().getByText("Created Difference Engines, owned by grace@example.com."))
      .toBeVisible();
    await expect.element(row("Difference Engines")).toBeVisible();
    expect(fake.membersOf("difference-engines")).toEqual([{ email: grace.email, role: "owner" }]);
  });

  it("refuses a logo that isn't an http(s) link, before asking the server", async () => {
    const fake = fakeWith();
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
    });
    await screen.getByRole("button", { name: "Create organization" }).click();
    await dialog().getByLabelText("Name").fill("Difference Engines");
    await dialog().getByLabelText("Logo URL").fill("javascript:alert(1)");
    await dialog().getByLabelText("Owner's email").fill(grace.email);
    await dialog().getByRole("button", { name: "Create organization" }).click();
    await expect
      .element(dialog().getByText("Enter a full http:// or https:// link."))
      .toBeVisible();
    expect(fake.hasOrganization("difference-engines")).toBe(false);
  });

  it("says when organizations can't load, and retries", async () => {
    const fake = fakeWith();
    const list = fake.adminOrganization.list;
    let down = true;
    fake.adminOrganization.list = (input) =>
      down
        ? Promise.resolve({
            data: null,
            error: { status: 500, statusText: "500", code: "INTERNAL", message: "Down" },
          })
        : list(input);
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
    });
    await expect.element(screen.getByText("Couldn't load organizations.")).toBeVisible();
    expect(screen.getByText("No organizations match.").query()).toBeNull();

    down = false;
    await screen.getByRole("button", { name: "Retry" }).click();
    await expect.element(row("Compilers")).toBeVisible();
  });

  it("tells someone the server refuses that they can't manage organizations, with no retry", async () => {
    const fake = fakeWith();
    // The client thinks Ada is an admin, but the server's admin check says no.
    fake.adminOrganization.list = () =>
      Promise.resolve({
        data: null,
        error: {
          status: 403,
          statusText: "403",
          code: "YOU_ARE_NOT_AN_ADMIN",
          message: "Only admins can manage every organization",
        },
      });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
    });
    await expect.element(screen.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await expect
      .element(screen.getByText("You do not have permission to manage organizations."))
      .toBeVisible();
    expect(screen.getByRole("button", { name: "Retry" }).query()).toBeNull();
  });

  // Lists that fail with `status`, counting the calls, under an app that retries twice.
  const renderFailing = async (status: number) => {
    const fake = fakeWith();
    const calls = { count: 0 };
    fake.adminOrganization.list = () => {
      calls.count += 1;
      return Promise.resolve({
        data: null,
        error: { status, statusText: String(status), code: "FAILED", message: "Failed" },
      });
    };
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
      queryClient: new QueryClient({ defaultOptions: { queries: { retry: 2, retryDelay: 0 } } }),
    });
    return { screen, calls };
  };

  it("keeps the app's retry setting for a failed load", async () => {
    const { screen, calls } = await renderFailing(500);
    await expect.element(screen.getByText("Couldn't load organizations.")).toBeVisible();
    expect(calls.count).toBe(3);
  });

  it("doesn't retry a refusal, whatever the app's retry setting", async () => {
    const { screen, calls } = await renderFailing(403);
    await expect.element(screen.getByRole("heading", { name: "Access denied" })).toBeVisible();
    expect(calls.count).toBe(1);
  });

  it("renames an organization and changes its slug", async () => {
    const fake = fakeWith();
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
    });
    await table().getByRole("button", { name: "Actions for Compilers" }).click();
    await page.getByRole("menuitem", { name: "Edit" }).click();
    await dialog().getByLabelText("URL slug").fill("engines");
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(dialog().getByText("That slug is taken. Try another.")).toBeVisible();
    await dialog().getByLabelText("Name").fill("Compiler Works");
    await dialog().getByLabelText("URL slug").fill("compiler-works");
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Saved Compiler Works.")).toBeVisible();
    await expect.element(row("Compiler Works").getByText("compiler-works")).toBeVisible();
    expect(fake.hasOrganization("compiler-works")).toBe(true);
    expect(screen.getByRole("dialog").query()).toBeNull();
  });

  it("deletes an organization once its name is typed", async () => {
    const fake = fakeWith();
    await renderWithAuth(null, {
      path: "/settings/admin?section=organizations",
      fake,
      plugins: plugins(fake),
    });
    await table().getByRole("button", { name: "Actions for Compilers" }).click();
    await page.getByRole("menuitem", { name: "Delete" }).click();
    const confirm = confirmDialog().getByRole("button", { name: "Delete" });
    await expect.element(confirm).toBeDisabled();
    await confirmDialog().getByLabelText("Type Compilers to confirm").fill("Compilers");
    await confirm.click();
    await expect.element(toasts().getByText("Deleted Compilers.")).toBeVisible();
    await expect.element(row("Compilers")).not.toBeInTheDocument();
    expect(fake.hasOrganization("compilers")).toBe(false);
  });

  it("hides Create organization from users who can't create one", async () => {
    const fake = fakeWith({ signedInAs: grace.email, onlyAdminsCreateOrganizations: true });
    const isAdmin = (user: User & { role?: string | null }) => user.role === "admin";
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/settings/organizations?create",
      fake,
      plugins: [organizationPlugin(fake, { canCreate: isAdmin })],
    });
    await expect.element(screen.getByRole("heading", { name: "Your organizations" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Create an organization" }).query()).toBeNull();
    expect(page.getByRole("dialog").query()).toBeNull();

    await screen.getByRole("button", { name: /^Grace Hopper/ }).click();
    await page.getByRole("menuitem", { name: /Organization/ }).click();
    await expect.element(page.getByRole("menuitemradio", { name: /Compilers/ })).toBeVisible();
    expect(page.getByRole("menuitem", { name: "Create an organization" }).query()).toBeNull();
  });

  it("refuses non-admins on the server too", async () => {
    const fake = fakeWith({ signedInAs: grace.email });
    const list = await fake.adminOrganization.list({ query: {} });
    expect(list.error?.code).toBe("YOU_ARE_NOT_AN_ADMIN");
  });
});
