import { describe, expect, it } from "vite-plus/test";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const signedIn = { users: [ada], signedInAs: ada.email };

describe("SettingsView", () => {
  it("sends a signed-out visitor to sign in and back", async () => {
    const { pathname, search } = await renderWithAuth(null, { path: "/settings/security" });
    await expect.poll(pathname).toBe("/auth/sign-in");
    expect(search()).toContain(`redirect=${encodeURIComponent("/settings/security")}`);
  });

  it("switches tabs by route", async () => {
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/settings/account",
      fake: signedIn,
    });
    await expect
      .element(screen.getByRole("tab", { name: "Account" }))
      .toHaveAttribute("aria-selected", "true");
    await expect.element(screen.getByRole("heading", { name: "Name" })).toBeVisible();

    await screen.getByRole("tab", { name: "Security" }).click();
    await expect.poll(pathname).toBe("/settings/security");
    await expect.element(screen.getByRole("heading", { name: "Password" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Name" }).query()).toBeNull();
  });

  it("adds plugin cards to their tab", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake: signedIn,
      plugins: [
        { id: "passkey", settings: [{ tab: "security", component: () => <h2>Passkeys</h2> }] },
      ],
    });
    await expect.element(screen.getByRole("heading", { name: "Passkeys" })).toBeVisible();
  });

  it("is the router's not-found for an unknown tab", async () => {
    const { screen } = await renderWithAuth(null, { path: "/settings/billing", fake: signedIn });
    await expect.element(screen.getByText("Not Found")).toBeVisible();
  });
});

describe("signing out from settings", () => {
  it("lands on a plain sign in, not one that redirects back to sign in", async () => {
    const { UserButton } = await import("@/registry/ui-sdk/components/auth/user-button");
    const { screen, pathname, search } = await renderWithAuth(<UserButton />, {
      path: "/settings/security",
      fake: signedIn,
    });
    await expect.element(screen.getByRole("heading", { name: "Password" })).toBeVisible();
    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await screen.getByRole("menuitem", { name: "Sign out" }).click();

    await expect.poll(pathname).toBe("/auth/sign-in");
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(pathname()).toBe("/auth/sign-in");
    expect(search()).not.toContain("redirect");
  });
});

describe("redirect", () => {
  it("ignores one that points back into the auth views", async () => {
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/auth/sign-in",
      fake: {
        users: [{ name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" }],
      },
      redirectTo: "/home",
    });
    await screen.getByLabelText("Email").fill("ada@example.com");
    await screen.getByLabelText("Password", { exact: true }).fill("analytical-engine");
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.poll(pathname).toBe("/home");
  });
});
