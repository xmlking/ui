import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { organizationPlugin } from "@/registry/ui-sdk/components/auth/organization/organization";
import { sanitizeSlug } from "@/registry/ui-sdk/components/auth/organization/slug";
import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";
import type { FakeOrganizationSeed } from "@/registry/ui-sdk/testing/fake-organization";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const mary = { name: "Mary Somerville", email: "mary@example.com", password: "connexion-1834" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

const engines = (extra: Partial<FakeOrganizationSeed> = {}): FakeOrganizationSeed => ({
  name: "Analytical Engines",
  slug: "engines",
  members: [
    { email: ada.email, role: "owner" },
    { email: grace.email, role: "member" },
  ],
  ...extra,
});

describe("sanitizeSlug", () => {
  it("makes a URL slug from any name", () => {
    expect(sanitizeSlug("Café Ünited, Inc.")).toBe("cafe-united-inc");
    expect(sanitizeSlug("  --Acme   Co--  ")).toBe("acme-co");
    expect(sanitizeSlug("Ω")).toBe("");
  });
});

describe("organizationPlugin: Organizations tab", () => {
  it("creates an organization from a name, with a slug that follows it, and makes it active", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [
        { name: "Taken", slug: "acme-inc", members: [{ email: grace.email, role: "owner" }] },
      ],
    });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/settings/organizations",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect.element(screen.getByText("You're not in any organization yet.")).toBeVisible();
    await screen.getByLabelText("Name").fill("Acme, Inc.");
    const slug = screen.getByLabelText("URL slug");
    await expect.element(slug).toHaveValue("acme-inc");
    await expect.element(screen.getByText("That slug is taken. Try another.")).toBeVisible();

    await slug.fill("acme");
    await screen.getByLabelText("Name").fill("Acme Works");
    // Edited by hand, the slug stops following the name.
    await expect.element(slug).toHaveValue("acme");
    await screen.getByRole("button", { name: "Create organization" }).click();

    await expect.element(toasts().getByText("Created Acme Works.")).toBeVisible();
    await expect.poll(pathname).toBe("/settings/organization");
    expect(fake.membersOf("acme")).toEqual([{ email: ada.email, role: "owner" }]);
    await expect.element(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Acme Works");
  });

  it("lists the user's organizations to switch between, and the invitations they received", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [
        engines(),
        {
          name: "Compilers",
          slug: "compilers",
          members: [{ email: ada.email, role: "owner" }],
          invitations: [{ email: grace.email, role: "admin", inviter: ada.email }],
        },
      ],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organizations",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    const list = screen.getByRole("list", { name: "Your organizations" });
    await list.getByRole("button", { name: "Switch to Analytical Engines" }).click();
    await expect.element(toasts().getByText("Switched to Analytical Engines.")).toBeVisible();
    await expect.element(list.getByText("Active")).toBeVisible();

    const received = screen.getByRole("list", { name: "Invitations" });
    await expect.element(received.getByText("Invited as Admin")).toBeVisible();
    await received.getByRole("button", { name: "Accept the invitation to Compilers" }).click();
    await expect.element(toasts().getByText("You joined Compilers.")).toBeVisible();
    expect(fake.membersOf("compilers")).toContainEqual({ email: grace.email, role: "admin" });
    await expect.element(list.getByText("Compilers")).toBeVisible();
  });
});

describe("organizationPlugin: switcher", () => {
  it("switches between the personal account and organizations from the user menu", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
    });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await page.getByRole("menuitem", { name: /Organization/ }).click();
    await expect
      .element(page.getByRole("menuitemradio", { name: "Personal account" }))
      .toHaveAttribute("aria-checked", "true");
    await page.getByRole("menuitemradio", { name: /Analytical Engines/ }).click();
    await expect.element(toasts().getByText("Switched to Analytical Engines.")).toBeVisible();

    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await page.getByRole("menuitem", { name: /Organization/ }).click();
    await expect
      .element(page.getByRole("menuitem", { name: "Organization settings" }))
      .toHaveAttribute("href", "/settings/organization");
  });
});

describe("organizationPlugin: Organization tab", () => {
  it("points to the Organizations tab without an active organization", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake: { users: [ada], signedInAs: ada.email },
      plugins: [organizationPlugin(createFakeAuthClient())],
    });
    await expect.element(screen.getByText("No organization selected")).toBeVisible();
  });

  it("lets an owner rename it, change roles and remove members", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace, mary],
      signedInAs: ada.email,
      organizations: [
        engines({
          members: [
            { email: ada.email, role: "owner" },
            { email: grace.email, role: "member" },
            { email: mary.email, role: "member" },
          ],
        }),
      ],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    const name = screen.getByRole("textbox", { name: "Name" });
    await expect.element(name).toHaveValue("Analytical Engines");
    await name.fill("Difference Engines");
    await screen.getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Organization saved.")).toBeVisible();

    const members = screen.getByRole("table", { name: "Members" });
    await expect.element(members.getByRole("row")).toHaveLength(4);
    await members.getByRole("combobox", { name: "Role of Grace Hopper" }).click();
    await page.getByRole("option", { name: "Admin" }).click();
    await expect.element(toasts().getByText("Grace Hopper is now Admin.")).toBeVisible();
    expect(fake.membersOf("engines")).toContainEqual({ email: grace.email, role: "admin" });

    // No role or remove for oneself.
    expect(members.getByRole("combobox", { name: "Role of Ada Lovelace" }).query()).toBeNull();
    await members.getByRole("button", { name: "Remove Mary Somerville" }).click();
    await expect.element(toasts().getByText("Removed Mary Somerville.")).toBeVisible();
    await expect.element(members.getByRole("row")).toHaveLength(3);
  });

  it("removes selected members at once, and pages through many", async () => {
    const extra = Array.from({ length: 11 }, (_, index) => ({
      name: `Member ${index + 1}`,
      email: `member${index + 1}@example.com`,
      password: "password-123",
    }));
    const fake = createFakeAuthClient({
      users: [ada, ...extra],
      signedInAs: ada.email,
      organizations: [
        {
          name: "Big",
          slug: "big",
          members: [
            { email: ada.email, role: "owner" },
            ...extra.map(({ email }) => ({ email, role: "member" })),
          ],
        },
      ],
      activeOrganization: "big",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect.element(screen.getByText("Page 1 of 2")).toBeVisible();
    await screen.getByRole("button", { name: "Next page" }).click();
    await expect.element(screen.getByText("Member 11")).toBeVisible();
    await screen.getByRole("button", { name: "Previous page" }).click();

    await screen.getByRole("checkbox", { name: "Select Member 1" }).click();
    await screen.getByRole("checkbox", { name: "Select Member 2" }).click();
    await screen.getByRole("button", { name: "Remove 2 selected" }).click();
    await expect.element(toasts().getByText("Removed 2 members.")).toBeVisible();
    expect(fake.membersOf("big")).toHaveLength(10);
    expect(screen.getByText("Page 1 of 2").query()).toBeNull();
  });

  it("leaves owners to owners: an admin can't change or remove one, nor make one", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace, mary],
      signedInAs: grace.email,
      organizations: [
        engines({
          members: [
            { email: ada.email, role: "owner" },
            { email: grace.email, role: "admin" },
            { email: mary.email, role: "member" },
          ],
        }),
      ],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    const members = screen.getByRole("table", { name: "Members" });
    await expect
      .element(members.getByRole("button", { name: "Remove Mary Somerville" }))
      .toBeVisible();
    expect(members.getByRole("combobox", { name: "Role of Ada Lovelace" }).query()).toBeNull();
    expect(members.getByRole("button", { name: "Remove Ada Lovelace" }).query()).toBeNull();
    expect(members.getByRole("checkbox", { name: "Select Ada Lovelace" }).query()).toBeNull();

    await members.getByRole("combobox", { name: "Role of Mary Somerville" }).click();
    await expect.element(page.getByRole("option", { name: "Admin" })).toBeVisible();
    expect(page.getByRole("option", { name: "Owner" }).query()).toBeNull();
  });

  it("shows a member what they can't change, read only", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect.element(screen.getByRole("textbox", { name: "Name" })).toBeDisabled();
    await expect.element(screen.getByRole("table", { name: "Members" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Invite a member" }).query()).toBeNull();
    expect(screen.getByRole("button", { name: /^Remove/ }).query()).toBeNull();
    expect(screen.getByRole("button", { name: "Delete organization" }).query()).toBeNull();
    await expect.element(screen.getByRole("button", { name: "Leave organization" })).toBeVisible();
  });

  it("invites by email with a role, lists the invitation, and cancels it", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await screen.getByRole("textbox", { name: "Email" }).fill(grace.email);
    await screen.getByRole("button", { name: "Send invitation" }).click();
    await expect.element(screen.getByText("They're already a member.")).toBeVisible();

    await screen.getByRole("textbox", { name: "Email" }).fill(mary.email);
    await screen.getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Admin" }).click();
    await screen.getByRole("button", { name: "Send invitation" }).click();
    await expect.element(toasts().getByText(`Invited ${mary.email}.`)).toBeVisible();
    expect(fake.lastToken(mary.email, "organization-invitation")).toBeDefined();

    const pending = screen.getByRole("list", { name: "Pending invitations" });
    await expect.element(pending.getByText(mary.email)).toBeVisible();
    await expect.element(pending.getByText(/^Admin ·/)).toBeVisible();
    await pending.getByRole("button", { name: `Cancel the invitation to ${mary.email}` }).click();
    await expect.element(screen.getByText("No pending invitations.")).toBeVisible();
  });

  it("leaves, refusing the only owner, and deletes once the slug is typed", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Leave organization" }).click();
    await screen.getByRole("button", { name: "Leave organization" }).click();
    await expect
      .element(toasts().getByText("You're the only owner.", { exact: false }))
      .toBeVisible();
    await screen.getByRole("button", { name: "Keep it" }).click();

    await screen.getByRole("button", { name: "Delete organization" }).click();
    const confirm = screen.getByRole("button", { name: "Delete organization" });
    await expect.element(confirm).toBeDisabled();
    await screen.getByLabelText("Type engines to confirm").fill("engines");
    await confirm.click();
    await expect.element(toasts().getByText("Deleted Analytical Engines.")).toBeVisible();
    await expect.poll(pathname).toBe("/settings/organizations");
    expect(fake.hasOrganization("engines")).toBe(false);
  });
});

describe("organizationPlugin: accept-invitation view", () => {
  it("signs the invitee in first, then joins and opens the organization", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace, mary],
      organizations: [
        engines({ invitations: [{ email: mary.email, role: "admin", inviter: ada.email }] }),
      ],
    });
    const id = fake.lastToken(mary.email, "organization-invitation")!;
    const { screen, pathname } = await renderWithAuth(null, {
      path: `/auth/accept-invitation?id=${id}`,
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect.poll(pathname).toBe("/auth/sign-in");
    await screen.getByLabelText("Email").fill(mary.email);
    await screen.getByLabelText("Password").fill(mary.password);
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect
      .element(screen.getByRole("heading", { name: "Join Analytical Engines" }))
      .toBeVisible();
    await expect
      .element(screen.getByText(`${ada.email} invited you to join as Admin.`))
      .toBeVisible();
    await screen.getByRole("button", { name: "Accept" }).click();
    await expect.element(toasts().getByText("You joined Analytical Engines.")).toBeVisible();
    await expect.poll(pathname).toBe("/settings/organization");
    expect(fake.membersOf("engines")).toContainEqual({ email: mary.email, role: "admin" });
  });

  it("says when an invitation is gone, or isn't for this user", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace, mary],
      signedInAs: grace.email,
      organizations: [
        engines({ invitations: [{ email: mary.email, role: "member", inviter: ada.email }] }),
      ],
    });
    const id = fake.lastToken(mary.email, "organization-invitation")!;
    const { screen } = await renderWithAuth(null, {
      path: `/auth/accept-invitation?id=${id}`,
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect.element(screen.getByText("This invitation is no longer valid")).toBeVisible();
  });
});

describe("organizationPlugin({ teams })", () => {
  it("creates a team, puts members in it, and switches team from the user menu", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await expect.element(screen.getByText("No teams yet.")).toBeVisible();
    await screen.getByLabelText("New team").fill("Design");
    await screen.getByRole("button", { name: "Create team" }).click();
    await expect.element(toasts().getByText("Created Design.")).toBeVisible();

    await screen.getByRole("button", { name: "Show the members of Design" }).click();
    await screen.getByRole("checkbox", { name: "Ada Lovelace is in Design" }).click();
    await expect
      .element(screen.getByRole("checkbox", { name: "Ada Lovelace is in Design" }))
      .toBeChecked();

    await screen
      .getByRole("button", { name: /Ada Lovelace/ })
      .first()
      .click();
    await page.getByRole("menuitem", { name: "Team" }).click();
    await page.getByRole("menuitemradio", { name: "Design" }).click();
    await expect.element(toasts().getByText("Switched to Design.")).toBeVisible();
  });
});

describe("organizationPlugin({ roles })", () => {
  it("creates a custom role from permissions, offers it, and deletes it", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { roles: true })],
    });
    const roles = screen.getByRole("list", { name: "Roles" });
    await expect.element(roles.getByText("Built in")).toHaveLength(3);
    await screen.getByLabelText("New role").fill("billing");
    await screen.getByRole("button", { name: "Create role" }).click();
    await expect.element(screen.getByText("Choose at least one permission.")).toBeVisible();

    await screen.getByRole("checkbox", { name: "invitation: create" }).click();
    await screen.getByRole("button", { name: "Create role" }).click();
    await expect.element(toasts().getByText("Created the billing role.")).toBeVisible();
    await expect.element(roles.getByText("billing")).toBeVisible();

    await screen.getByRole("combobox", { name: "Role of Grace Hopper" }).click();
    await expect.element(page.getByRole("option", { name: "billing" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await roles.getByRole("button", { name: "Delete the billing role" }).click();
    await expect.element(toasts().getByText("Deleted the billing role.")).toBeVisible();
  });
});
