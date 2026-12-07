import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { adminPlugin, ImpersonationBanner } from "@/registry/ui-sdk/components/auth/admin/admin";
import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  role: "admin",
};
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const mary = { name: "Mary Somerville", email: "mary@example.com", password: "connexion-1834" };
const toasts = () => page.getByRole("region", { name: "Notifications" });
const dialog = () => page.getByRole("dialog");
const confirmDialog = () => page.getByRole("alertdialog");
const table = () => page.getByRole("table", { name: "Users" });
const row = (name: string) => table().getByRole("row").filter({ hasText: name });

async function openActions(name: string) {
  await table()
    .getByRole("button", { name: `Actions for ${name}` })
    .click();
}

describe("adminPlugin", () => {
  it("shows the Admin tab to admins only", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace], signedInAs: grace.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin",
      fake,
      plugins: [adminPlugin(fake)],
    });
    await expect.element(screen.getByText("Not Found")).toBeVisible();

    const admin = createFakeAuthClient({ users: [ada, grace], signedInAs: ada.email });
    const second = await renderWithAuth(null, {
      path: "/settings/account",
      fake: admin,
      plugins: [adminPlugin(admin)],
    });
    await second.screen.getByRole("tab", { name: "Admin" }).click();
    await expect.element(row("Grace Hopper").getByText("grace@example.com")).toBeVisible();
    await expect.element(row("Ada Lovelace").getByText("You")).toBeVisible();
  });

  it("searches by email or name, a page at a time", async () => {
    const others = Array.from({ length: 11 }, (_, index) => ({
      name: `User ${index + 1}`,
      email: `user${index + 1}@example.com`,
    }));
    const fake = createFakeAuthClient({ users: [ada, grace, ...others], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin",
      fake,
      plugins: [adminPlugin(fake)],
    });
    await expect.element(screen.getByText("Page 1 of 2")).toBeVisible();
    await screen.getByRole("button", { name: "Next page" }).click();
    await expect.element(screen.getByText("Page 2 of 2")).toBeVisible();
    await expect.element(table().getByRole("row")).toHaveLength(4);

    await screen.getByRole("searchbox", { name: "Search users" }).fill("grace@");
    await expect.element(row("Grace Hopper")).toBeVisible();
    await expect.element(table().getByRole("row")).toHaveLength(2);
    await expect.element(screen.getByText("Page 1 of 2")).not.toBeInTheDocument();

    await screen.getByRole("searchbox", { name: "Search users" }).fill("lovelace");
    await expect.element(table().getByText("No users match.")).toBeVisible();
    await screen.getByRole("combobox", { name: "Search by" }).click();
    await page.getByRole("option", { name: "Name" }).click();
    await expect.element(row("Ada Lovelace")).toBeVisible();
  });

  it("creates a user", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin",
      fake,
      plugins: [adminPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Create user" }).click();
    await dialog().getByLabelText("Name").fill("Mary Somerville");
    await dialog().getByLabelText("Email").fill(ada.email);
    await dialog().getByLabelText("Password").fill("connexion-1834");
    await dialog().getByRole("button", { name: "Create user" }).click();
    await expect
      .element(dialog().getByText("An account with that email already exists."))
      .toBeVisible();
    await dialog().getByLabelText("Email").fill(mary.email);
    await dialog().getByRole("button", { name: "Create user" }).click();
    await expect.element(toasts().getByText("Created Mary Somerville.")).toBeVisible();
    await expect.element(row("Mary Somerville").getByText("User", { exact: true })).toBeVisible();
    expect(fake.hasUser(mary.email)).toBe(true);
  });

  it("changes a role and sets a password", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/admin",
      fake,
      plugins: [adminPlugin(fake)],
    });
    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Change role" }).click();
    await dialog().getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Admin" }).click();
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Grace Hopper is now Admin.")).toBeVisible();
    await expect.element(row("Grace Hopper").getByText("Admin", { exact: true })).toBeVisible();

    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Set password" }).click();
    await dialog().getByLabelText("New password").fill("short");
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(dialog().getByText("Use at least 8 characters.")).toBeVisible();
    await dialog().getByLabelText("New password").fill("nanosecond-wire");
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Set Grace Hopper's password.")).toBeVisible();
    await expect.element(screen.getByRole("dialog")).not.toBeInTheDocument();
  });

  it("bans a user for a while, which stops them signing in, then lifts it", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace], signedInAs: ada.email });
    await renderWithAuth(null, { path: "/settings/admin", fake, plugins: [adminPlugin(fake)] });
    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Ban" }).click();
    await dialog().getByLabelText("Reason").fill("Spam");
    await dialog().getByRole("combobox", { name: "For" }).click();
    await page.getByRole("option", { name: "7 days" }).click();
    await dialog().getByRole("button", { name: "Ban" }).click();
    await expect.element(toasts().getByText("Banned Grace Hopper.")).toBeVisible();
    await expect.element(row("Grace Hopper").getByText(/^Banned until /)).toBeVisible();

    const signIn = await fake.signIn.email({ email: grace.email, password: grace.password });
    expect(signIn.error?.code).toBe("BANNED_USER");
    await fake.signIn.email({ email: ada.email, password: ada.password });

    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Lift ban" }).click();
    await expect.element(toasts().getByText("Lifted Grace Hopper's ban.")).toBeVisible();
    await expect.element(row("Grace Hopper").getByText("Active")).toBeVisible();
  });

  it("doesn't offer to ban, delete or impersonate yourself", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    await renderWithAuth(null, { path: "/settings/admin", fake, plugins: [adminPlugin(fake)] });
    await openActions("Ada Lovelace");
    await expect.element(page.getByRole("menuitem", { name: "Change role" })).toBeVisible();
    await expect.element(page.getByRole("menuitem", { name: "Ban" })).not.toBeInTheDocument();
    await expect
      .element(page.getByRole("menuitem", { name: "Delete user" }))
      .not.toBeInTheDocument();
    await expect
      .element(page.getByRole("menuitem", { name: "Sign in as them" }))
      .not.toBeInTheDocument();
  });

  it("signs a user out everywhere, and deletes one after asking", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace, mary], signedInAs: ada.email });
    await renderWithAuth(null, { path: "/settings/admin", fake, plugins: [adminPlugin(fake)] });
    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Sign out everywhere" }).click();
    await confirmDialog().getByRole("button", { name: "Sign out" }).click();
    await expect.element(toasts().getByText("Signed Grace Hopper out everywhere.")).toBeVisible();

    await openActions("Mary Somerville");
    await page.getByRole("menuitem", { name: "Delete user" }).click();
    await expect
      .element(confirmDialog().getByRole("heading", { name: "Delete Mary Somerville?" }))
      .toBeVisible();
    await confirmDialog().getByRole("button", { name: "Delete" }).click();
    await expect.element(toasts().getByText("Deleted Mary Somerville.")).toBeVisible();
    await expect.element(row("Mary Somerville")).not.toBeInTheDocument();
    expect(fake.hasUser(mary.email)).toBe(false);
  });

  it("signs in as a user, with a banner and a menu item to stop", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace], signedInAs: ada.email });
    const { screen, pathname } = await renderWithAuth(
      <>
        <ImpersonationBanner client={fake} />
        <UserButton />
      </>,
      { path: "/settings/admin", fake, plugins: [adminPlugin(fake)] },
    );
    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Sign in as them" }).click();
    await expect.poll(pathname).toBe("/");
    const banner = screen.getByRole("status").filter({ hasText: "You're signed in as" });
    await expect.element(banner.getByText("You're signed in as Grace Hopper.")).toBeVisible();

    await screen.getByRole("button", { name: /^Grace Hopper/ }).click();
    await page.getByRole("menuitem", { name: "Stop impersonating" }).click();
    await expect.poll(pathname).toBe("/settings/admin");
    await expect.element(screen.getByRole("button", { name: /^Ada Lovelace/ })).toBeVisible();
    await expect.element(banner).not.toBeInTheDocument();
  });

  it("stops impersonating from the banner too", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace], signedInAs: ada.email });
    const { screen, pathname } = await renderWithAuth(<ImpersonationBanner client={fake} />, {
      path: "/settings/admin",
      fake,
      plugins: [adminPlugin(fake)],
    });
    await openActions("Grace Hopper");
    await page.getByRole("menuitem", { name: "Sign in as them" }).click();
    await screen.getByRole("button", { name: "Stop impersonating" }).click();
    await expect.poll(pathname).toBe("/settings/admin");
    await expect.element(row("Ada Lovelace").getByText("You")).toBeVisible();
    await userEvent.keyboard("{Escape}");
  });
});
