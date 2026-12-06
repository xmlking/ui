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
// Dialogs render outside the spec's container.
const dialog = () => page.getByRole("dialog");
const confirmDialog = () => page.getByRole("alertdialog");
const addDialog = (team: string) => page.getByRole("dialog", { name: `Add to ${team}` });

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
    await screen.getByRole("button", { name: "Create an organization" }).click();
    await dialog().getByLabelText("Name").fill("Acme, Inc.");
    const slug = dialog().getByLabelText("URL slug");
    await expect.element(slug).toHaveValue("acme-inc");
    await expect.element(dialog().getByText("That slug is taken. Try another.")).toBeVisible();

    await slug.fill("acme");
    await dialog().getByLabelText("Name").fill("Acme Works");
    // Edited by hand, the slug stops following the name.
    await expect.element(slug).toHaveValue("acme");
    await dialog().getByRole("button", { name: "Create organization" }).click();

    await expect.element(toasts().getByText("Created Acme Works.")).toBeVisible();
    await expect.poll(pathname).toBe("/settings/organization");
    expect(fake.membersOf("acme")).toEqual([{ email: ada.email, role: "owner" }]);
    await expect.element(screen.getByRole("textbox", { name: "Name" })).toHaveValue("Acme Works");
  });

  it("opens the create dialog from a ?create link, like the user menu's", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    await renderWithAuth(null, {
      path: "/settings/organizations?create",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect
      .element(dialog().getByRole("heading", { name: "Create an organization" }))
      .toBeVisible();
    await expect.element(dialog().getByLabelText("Name")).toHaveFocus();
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

describe("organizationPlugin: invitations in the user menu", () => {
  const invited = () =>
    createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [
        engines({ members: [{ email: ada.email, role: "owner" }], invitations: [] }),
        {
          name: "Compilers",
          slug: "compilers",
          members: [{ email: ada.email, role: "owner" }],
          invitations: [{ email: grace.email, role: "member", inviter: ada.email }],
        },
        {
          name: "Debuggers",
          slug: "debuggers",
          members: [{ email: ada.email, role: "owner" }],
          invitations: [{ email: grace.email, role: "admin", inviter: ada.email }],
        },
      ],
    });

  it("lists pending invitations as one menu item, under Settings, that opens them", async () => {
    const fake = invited();
    const { screen, pathname } = await renderWithAuth(<UserButton />, {
      path: "/",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await screen.getByRole("button", { name: /Grace Hopper/ }).click();
    const items = page.getByRole("menuitem");
    await expect.element(items.nth(1)).toHaveAccessibleName("2 invitations");
    // The Organization row doesn't count them again.
    await expect
      .element(page.getByRole("menuitem", { name: /Organization/ }))
      .not.toHaveAccessibleName(/invitation/);

    await page.getByRole("menuitem", { name: "2 invitations" }).click();
    await expect.poll(pathname).toBe("/settings/organizations");

    // Answering one updates the count.
    await screen.getByRole("button", { name: "Accept the invitation to Compilers" }).click();
    await expect.element(page.getByText("You joined Compilers.")).toBeVisible();
    await screen.getByRole("button", { name: /Grace Hopper/ }).click();
    await expect.element(page.getByRole("menuitem", { name: "1 invitation" })).toBeVisible();
  });

  it("counts them on the avatar too, as part of the button's name", async () => {
    const fake = invited();
    const { screen } = await renderWithAuth(
      <>
        <UserButton />
        <UserButton size="icon" />
      </>,
      { path: "/", fake, plugins: [organizationPlugin(fake)] },
    );
    const [full, icon] = [
      screen.getByRole("button", { name: /Grace Hopper/ }).first(),
      screen.getByRole("button", { name: /Grace Hopper/ }).last(),
    ];
    await expect.element(full).toHaveAccessibleName(/2 invitations/);
    await expect.element(icon).toHaveAccessibleName(/^Grace Hopper\s*, 2 invitations$/);
    await expect.element(icon.getByText("2", { exact: true })).toBeVisible();
  });

  it("clears the avatar's count once every invitation is answered, from the card or the link", async () => {
    const fake = invited();
    const [compilers, debuggers] = [fake.outbox[0]!, fake.outbox[1]!];
    const { screen, router } = await renderWithAuth(<UserButton size="icon" />, {
      path: "/settings/organizations",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    const avatar = screen.getByRole("button", { name: /Grace Hopper/ }).first();
    await expect.element(avatar).toHaveAccessibleName(/2 invitations/);

    // One from the Invitations card…
    await screen.getByRole("button", { name: "Decline the invitation to Compilers" }).click();
    await expect.element(avatar).toHaveAccessibleName(/1 invitation$/);

    // …and one from the emailed link's accept view.
    await router.navigate({ href: `/auth/accept-invitation?id=${debuggers.token}` });
    await screen.getByRole("button", { name: "Accept" }).click();
    await expect.element(page.getByText("You joined Debuggers.")).toBeVisible();
    await expect.element(avatar).toHaveAccessibleName(/^Grace Hopper$/);
    expect(avatar.element().textContent).not.toMatch(/\d/);
    expect(compilers.kind).toBe("organization-invitation");
  });

  it("asks an unverified user to verify their email to see invitations", async () => {
    const fake = createFakeAuthClient({
      users: [ada, { ...grace, emailVerified: false }],
      signedInAs: grace.email,
      organizations: [
        engines({
          members: [{ email: ada.email, role: "owner" }],
          invitations: [{ email: grace.email, role: "member", inviter: ada.email }],
        }),
      ],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organizations",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect
      .element(screen.getByText("Verify your email to see the invitations sent to it."))
      .toBeVisible();
    await screen.getByRole("button", { name: "Send verification email" }).click();
    await expect.element(toasts().getByText(`Check ${grace.email} for the link.`)).toBeVisible();
    expect(fake.lastToken(grace.email, "verification")).toBeDefined();

    fake.verifyEmail(grace.email);
    await screen.getByRole("button", { name: "I've verified it" }).click();
    await expect.element(screen.getByText("Invited as Member")).toBeVisible();
  });

  it("shows no count without invitations", async () => {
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
    const button = screen.getByRole("button", { name: /Ada Lovelace/ });
    await expect.element(button).toBeVisible();
    expect(button.element().textContent).not.toMatch(/invitation/);
    await button.click();
    const item = page.getByRole("menuitem", { name: /Organization/ });
    await expect.element(item).toBeVisible();
    expect(item.element().textContent).not.toMatch(/invitation/);
    await item.click();
    await expect
      .element(page.getByRole("menuitem", { name: "Create an organization" }))
      .toBeVisible();
    expect(page.getByRole("menuitem", { name: /invitation/ }).query()).toBeNull();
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
    await expect
      .element(confirmDialog().getByRole("heading", { name: "Remove Mary Somerville?" }))
      .toBeVisible();
    await confirmDialog().getByRole("button", { name: "Remove", exact: true }).click();
    await expect.element(toasts().getByText("Removed Mary Somerville.")).toBeVisible();
    expect(confirmDialog().query()).toBeNull();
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
    await expect
      .element(confirmDialog().getByRole("heading", { name: "Remove 2 members?" }))
      .toBeVisible();
    await confirmDialog().getByRole("button", { name: "Remove", exact: true }).click();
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
    await screen.getByRole("button", { name: "Invite member" }).click();
    await dialog().getByRole("textbox", { name: "Email" }).fill(grace.email);
    await dialog().getByRole("button", { name: "Send invitation" }).click();
    await expect.element(dialog().getByText("They're already a member.")).toBeVisible();

    await dialog().getByRole("textbox", { name: "Email" }).fill(mary.email);
    await dialog().getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Admin" }).click();
    await dialog().getByRole("button", { name: "Send invitation" }).click();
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
    await confirmDialog().getByRole("button", { name: "Leave organization" }).click();
    // The refusal shows in the dialog, which stays open to try again or cancel.
    await expect
      .element(confirmDialog().getByText("You're the only owner.", { exact: false }))
      .toBeVisible();
    await confirmDialog().getByRole("button", { name: "Cancel" }).click();
    expect(confirmDialog().query()).toBeNull();

    await screen.getByRole("button", { name: "Delete organization" }).click();
    const confirm = confirmDialog().getByRole("button", { name: "Delete organization" });
    await expect.element(confirm).toBeDisabled();
    await confirmDialog().getByLabelText("Type engines to confirm").fill("engines");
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
    await screen.getByRole("button", { name: "New team" }).click();
    await dialog().getByLabelText("Name").fill("Design");
    await dialog().getByRole("button", { name: "Create team" }).click();
    await expect.element(toasts().getByText("Created Design.")).toBeVisible();

    // Not in the team, Ada can't see who's in it, nor add to it: she can join it.
    expect(screen.getByRole("button", { name: "Add to Design" }).query()).toBeNull();
    await screen.getByRole("button", { name: "Show the members of Design" }).click();
    await expect
      .element(screen.getByText("Only the team's members can see who's in it.", { exact: false }))
      .toBeVisible();
    await screen.getByRole("button", { name: "Join Design" }).click();
    await expect.element(toasts().getByText("You joined Design.")).toBeVisible();
    expect(screen.getByRole("button", { name: "Join Design" }).query()).toBeNull();

    const members = screen.getByRole("list", { name: "Members of Design" });
    await expect.element(members.getByText("Ada Lovelace")).toBeVisible();
    await screen.getByRole("button", { name: "Add to Design" }).click();
    await addDialog("Design").getByRole("combobox", { name: "Member" }).click();
    // Only people not in the team yet.
    expect(page.getByRole("option", { name: "Ada Lovelace" }).query()).toBeNull();
    await page.getByRole("option", { name: "Grace Hopper" }).click();
    await addDialog("Design").getByRole("button", { name: "Add", exact: true }).click();
    await expect.element(members.getByText("Grace Hopper")).toBeVisible();
    expect(fake.teamMembersOf("engines", "Design")).toEqual([ada.email, grace.email]);

    await members.getByRole("button", { name: "Remove Grace Hopper from Design" }).click();
    await expect.element(toasts().getByText("Removed Grace Hopper from Design.")).toBeVisible();
    await expect.element(members.getByText("Grace Hopper")).not.toBeInTheDocument();
    expect(fake.teamMembersOf("engines", "Design")).toEqual([ada.email]);

    await screen.getByRole("button", { name: "Rename Design" }).click();
    await dialog().getByLabelText("Name").fill("Product design");
    await dialog().getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Renamed the team to Product design.")).toBeVisible();
    expect(dialog().query()).toBeNull();
    await expect.element(screen.getByText("Product design")).toBeVisible();
    await expect.element(screen.getByText("Your team")).toBeVisible();

    await screen
      .getByRole("button", { name: /Ada Lovelace/ })
      .first()
      .click();
    await page.getByRole("menuitem", { name: "Team" }).click();
    await page.getByRole("menuitemradio", { name: "Product design" }).click();
    await expect.element(toasts().getByText("Switched to Product design.")).toBeVisible();
  });

  it("offers to create and manage teams from the user menu, even before there are any", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await page.getByRole("menuitem", { name: "Team" }).click();
    await expect
      .element(page.getByRole("menuitem", { name: "Manage teams" }))
      .toHaveAttribute("href", "/settings/organization");
    const create = page.getByRole("menuitem", { name: "Create a team" });
    await expect.element(create).toHaveAttribute("href", "/settings/organization?new-team");
    await create.click();
    await expect.element(dialog().getByRole("heading", { name: "New team" })).toBeVisible();
  });

  it("opens New team from the menu while already on the Organization tab, and closes it", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen, search } = await renderWithAuth(<UserButton />, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await expect.element(screen.getByRole("heading", { name: "Teams" })).toBeVisible();
    await screen
      .getByRole("button", { name: /Ada Lovelace/ })
      .first()
      .click();
    await page.getByRole("menuitem", { name: "Team" }).click();
    await page.getByRole("menuitem", { name: "Create a team" }).click();
    await expect.element(dialog().getByRole("heading", { name: "New team" })).toBeVisible();

    await dialog().getByRole("button", { name: "Cancel" }).click();
    expect(dialog().query()).toBeNull();
    expect(search()).toBe("");
  });

  it("opens Create organization from the menu while already on the Organizations tab", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines()],
    });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/settings/organizations",
      fake,
      plugins: [organizationPlugin(fake)],
    });
    await expect.element(screen.getByRole("heading", { name: "Your organizations" })).toBeVisible();
    await screen
      .getByRole("button", { name: /Ada Lovelace/ })
      .first()
      .click();
    await page.getByRole("menuitem", { name: /Organization/ }).click();
    await page.getByRole("menuitem", { name: "Create an organization" }).click();
    await expect
      .element(dialog().getByRole("heading", { name: "Create an organization" }))
      .toBeVisible();
  });

  it("doesn't offer a member who can't create teams to create one", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [engines()],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: /Grace Hopper/ }).click();
    await page.getByRole("menuitem", { name: "Team" }).click();
    await expect.element(page.getByRole("menuitem", { name: "Manage teams" })).toBeVisible();
    expect(page.getByRole("menuitem", { name: "Create a team" }).query()).toBeNull();
  });

  it("invites into a team, which the invitee joins on accepting", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace, mary],
      signedInAs: ada.email,
      organizations: [engines({ teams: [{ name: "Design" }] })],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: "Invite member" }).click();
    await dialog().getByRole("textbox", { name: "Email" }).fill(mary.email);
    await dialog().getByRole("combobox", { name: "Team" }).click();
    await page.getByRole("option", { name: "Design" }).click();
    await dialog().getByRole("button", { name: "Send invitation" }).click();
    await expect.element(toasts().getByText(`Invited ${mary.email}.`)).toBeVisible();
    const pending = screen.getByRole("list", { name: "Pending invitations" });
    await expect.element(pending.getByText("Member · Design", { exact: false })).toBeVisible();

    await fake.signOut();
    await fake.signIn.email({ email: mary.email, password: mary.password });
    await fake.organization.acceptInvitation({
      invitationId: fake.lastToken(mary.email, "organization-invitation")!,
    });
    expect(fake.teamMembersOf("engines", "Design")).toEqual([mary.email]);
  });

  it("offers no team choice without teams", async () => {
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
    await screen.getByRole("button", { name: "Invite member" }).click();
    await expect.element(dialog().getByRole("combobox", { name: "Role" })).toBeVisible();
    expect(dialog().getByRole("combobox", { name: "Team" }).query()).toBeNull();
  });

  it("shows a plain member their team, without add, rename, remove or delete", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [engines({ teams: [{ name: "Design", members: [ada.email, grace.email] }] })],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: "Show the members of Design" }).click();
    const members = screen.getByRole("list", { name: "Members of Design" });
    await expect.element(members.getByText("Ada Lovelace")).toBeVisible();
    expect(members.getByRole("button", { name: /^Remove/ }).query()).toBeNull();
    for (const name of ["Add to Design", "Rename Design", "Delete Design"]) {
      expect(screen.getByRole("button", { name }).query()).toBeNull();
    }
  });

  it("doesn't offer to join a team to a member whose role can't change teams", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: grace.email,
      organizations: [engines({ teams: [{ name: "Design", members: [ada.email] }] })],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: "Show the members of Design" }).click();
    await expect
      .element(screen.getByText("Only the team's members can see who's in it.", { exact: false }))
      .toBeVisible();
    expect(screen.getByRole("button", { name: "Join Design" }).query()).toBeNull();
    expect(screen.getByRole("button", { name: "Add to Design" }).query()).toBeNull();
  });

  it("says why there's no one to add", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [
        engines({
          members: [{ email: ada.email, role: "owner" }],
          teams: [{ name: "Design", members: [ada.email] }],
        }),
      ],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: "Add to Design" }).click();
    await expect
      .element(
        addDialog("Design").getByText("Everyone in the organization is in this team.", {
          exact: false,
        }),
      )
      .toBeVisible();
    expect(
      addDialog("Design").getByRole("button", { name: "Add", exact: true }).query(),
    ).toBeNull();
  });

  it("asks before deleting a team", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines({ teams: [{ name: "Design" }, { name: "Research" }] })],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await screen.getByRole("button", { name: "Delete Design" }).click();
    await confirmDialog().getByRole("button", { name: "Cancel" }).click();
    expect(fake.teamsOf("engines")).toHaveLength(2);

    await screen.getByRole("button", { name: "Delete Design" }).click();
    await confirmDialog().getByRole("button", { name: "Delete", exact: true }).click();
    await expect.element(toasts().getByText("Deleted Design.")).toBeVisible();
    expect(fake.teamsOf("engines")).toHaveLength(1);
  });

  it("won't delete the last team, and says why", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [engines({ teams: [{ name: "Design", members: [ada.email] }] })],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    const remove = screen.getByRole("button", { name: "Delete Design" });
    await expect.element(remove).toBeDisabled();
    await expect
      .element(remove)
      .toHaveAccessibleDescription("An organization keeps at least one team.");
  });

  it("won't delete the active team, and says why", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [
        engines({ teams: [{ name: "Design", members: [ada.email] }, { name: "Research" }] }),
      ],
      activeOrganization: "engines",
    });
    const design = fake.teamsOf("engines").find((team) => team.name === "Design")!;
    await fake.organization.setActiveTeam({ teamId: design.id });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    await expect
      .element(screen.getByRole("button", { name: "Delete Design" }))
      .toHaveAccessibleDescription(/your active team/);
  });

  it("stops adding at the server's member limit, and pages a long member list", async () => {
    const many = Array.from({ length: 9 }, (_, index) => ({
      name: `Member ${index + 1}`,
      email: `member${index + 1}@example.com`,
      password: "password-123",
    }));
    const fake = createFakeAuthClient({
      users: [ada, grace, ...many],
      signedInAs: ada.email,
      organizations: [
        engines({
          members: [
            { email: ada.email, role: "owner" },
            { email: grace.email, role: "member" },
            ...many.map(({ email }) => ({ email, role: "member" })),
          ],
          teams: [{ name: "Design", members: [ada.email, ...many.map(({ email }) => email)] }],
        }),
      ],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: { maximumMembersPerTeam: 10 } })],
    });
    await screen.getByRole("button", { name: "Show the members of Design" }).click();
    const members = screen.getByRole("list", { name: "Members of Design" });
    await expect.element(members.getByRole("listitem")).toHaveLength(8);
    const pages = screen.getByRole("navigation", { name: "Members of Design" });
    await expect.element(pages.getByText("Page 1 of 2")).toBeVisible();
    await pages.getByRole("button", { name: "Next page" }).click();
    await expect.element(members.getByRole("listitem")).toHaveLength(2);

    await screen.getByRole("button", { name: "Add to Design" }).click();
    await expect.element(addDialog("Design").getByText("This team is full.")).toBeVisible();
    expect(addDialog("Design").getByRole("combobox").query()).toBeNull();
  });

  it("pages a long list of teams", async () => {
    const fake = createFakeAuthClient({
      users: [ada, grace],
      signedInAs: ada.email,
      organizations: [
        engines({
          teams: Array.from({ length: 12 }, (_, index) => ({ name: `Team ${index + 1}` })),
        }),
      ],
      activeOrganization: "engines",
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/organization",
      fake,
      plugins: [organizationPlugin(fake, { teams: true })],
    });
    const teams = screen.getByRole("list", { name: "Teams" });
    await expect.element(teams.getByRole("listitem")).toHaveLength(10);
    await screen
      .getByRole("navigation", { name: "Teams" })
      .getByRole("button", { name: "Next page" })
      .click();
    await expect.element(teams.getByRole("listitem")).toHaveLength(2);
    await expect.element(teams.getByText("Team 12")).toBeVisible();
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
    await screen.getByRole("button", { name: "New role" }).click();
    await dialog().getByLabelText("Name").fill("billing");
    await dialog().getByRole("button", { name: "Create role" }).click();
    await expect.element(dialog().getByText("Choose at least one permission.")).toBeVisible();

    await dialog().getByRole("checkbox", { name: "invitation: create" }).click();
    await dialog().getByRole("button", { name: "Create role" }).click();
    await expect.element(toasts().getByText("Created the billing role.")).toBeVisible();
    await expect.element(roles.getByText("billing")).toBeVisible();

    await screen.getByRole("combobox", { name: "Role of Grace Hopper" }).click();
    await expect.element(page.getByRole("option", { name: "billing" })).toBeVisible();
    await userEvent.keyboard("{Escape}");
    await roles.getByRole("button", { name: "Delete the billing role" }).click();
    await confirmDialog().getByRole("button", { name: "Delete", exact: true }).click();
    await expect.element(toasts().getByText("Deleted the billing role.")).toBeVisible();
  });
});
