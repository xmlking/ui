import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { anonymousPlugin } from "@/registry/ui-sdk/components/auth/anonymous/anonymous";
import { lastLoginMethodPlugin } from "@/registry/ui-sdk/components/auth/last-login-method/last-login-method";
import { magicLinkPlugin } from "@/registry/ui-sdk/components/auth/magic-link/magic-link";
import { multiSessionPlugin } from "@/registry/ui-sdk/components/auth/multi-session/multi-session";
import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

describe("lastLoginMethodPlugin", () => {
  it("marks the method used last on this device", async () => {
    const fake = createFakeAuthClient({ users: [ada], lastLoginMethod: "github" });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake,
      socialProviders: ["github"],
      plugins: [lastLoginMethodPlugin(fake), magicLinkPlugin(fake)],
    });
    const github = screen.getByRole("button", { name: /Continue with GitHub/ });
    await expect.element(github.getByText("Last used")).toBeVisible();
    expect(screen.getByText("Last used").elements()).toHaveLength(1);
  });

  it("follows the method signed in with", async () => {
    const fake = createFakeAuthClient({ users: [ada], lastLoginMethod: "magic-link" });
    await fake.signIn.email({ email: ada.email, password: ada.password });
    await fake.signOut();
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake,
      plugins: [lastLoginMethodPlugin(fake), magicLinkPlugin(fake)],
    });
    await expect
      .element(screen.getByRole("button", { name: /^Sign in/ }).getByText("Last used"))
      .toBeVisible();
    expect(
      screen
        .getByRole("link", { name: /Email me a sign-in link/ })
        .getByText("Last used")
        .query(),
    ).toBeNull();
  });

  it("shows nothing without the plugin", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake: { users: [ada], lastLoginMethod: "email" },
    });
    await expect.element(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(screen.getByText("Last used").query()).toBeNull();
  });
});

describe("anonymousPlugin", () => {
  it("continues as a guest, then offers sign up and links the guest to the new account", async () => {
    const fake = createFakeAuthClient();
    const { screen, pathname } = await renderWithAuth(<UserButton />, {
      path: "/auth/sign-in?redirect=/notes",
      fake,
      plugins: [anonymousPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Continue as guest" }).click();
    await expect.poll(pathname).toBe("/notes");
    const guest = (await fake.getSession()).data?.user;

    // An icon, not the initials of better-auth's placeholder name.
    expect(screen.getByRole("button", { name: /Guest/ }).element().textContent).toBe("Guest");
    await screen.getByRole("button", { name: /Guest/ }).click();
    expect(page.getByRole("menuitem", { name: /Settings/ }).query()).toBeNull();
    await page.getByRole("menuitem", { name: /Sign up/ }).click();
    await expect.poll(pathname).toBe("/auth/sign-up");
    await expect
      .element(screen.getByText("You're using a guest account.", { exact: false }))
      .toBeVisible();

    await screen.getByLabelText("Name").fill(ada.name);
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password").fill(ada.password);
    await screen.getByRole("button", { name: "Create account" }).click();
    await expect.poll(pathname).toBe("/");
    const user = (await fake.getSession()).data?.user;
    expect(user?.email).toBe(ada.email);
    expect(user?.id).not.toBe(guest?.id);
    expect(fake.hasUser(guest!.email)).toBe(false);
  });
});

describe("multiSessionPlugin", () => {
  it("switches between the accounts on this device from the user menu", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace] });
    await fake.signIn.email({ email: ada.email, password: ada.password });
    await fake.signIn.email({ email: grace.email, password: grace.password });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/",
      fake,
      plugins: [multiSessionPlugin(fake)],
    });
    await screen.getByRole("button", { name: /Grace Hopper/ }).click();
    await page.getByRole("menuitem", { name: "Switch account" }).click();
    await expect
      .element(page.getByRole("menuitemradio", { name: /Grace Hopper/ }))
      .toHaveAttribute("aria-checked", "true");
    await page.getByRole("menuitemradio", { name: /Ada Lovelace/ }).click();

    await expect.element(toasts().getByText("Switched to Ada Lovelace.")).toBeVisible();
    await expect.element(screen.getByRole("button", { name: /Ada Lovelace/ })).toBeVisible();
    expect((await fake.getSession()).data?.user.email).toBe(ada.email);
  });

  it("adds an account through sign in, coming back here", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/projects",
      fake,
      plugins: [multiSessionPlugin(fake)],
    });
    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await page.getByRole("menuitem", { name: "Switch account" }).click();
    await expect
      .element(page.getByRole("menuitem", { name: "Add an account" }))
      .toHaveAttribute("href", "/auth/sign-in?redirect=%2Fprojects");
  });

  it("lists them on the security tab, to switch or sign out one", async () => {
    const fake = createFakeAuthClient({ users: [ada, grace] });
    await fake.signIn.email({ email: grace.email, password: grace.password });
    await fake.signIn.email({ email: ada.email, password: ada.password });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [multiSessionPlugin(fake)],
    });
    const list = screen.getByRole("list", { name: "Accounts on this device" });
    await expect.element(list.getByRole("listitem")).toHaveLength(2);
    await list.getByRole("button", { name: "Sign out Grace Hopper" }).click();
    await expect.element(toasts().getByText("Signed out Grace Hopper.")).toBeVisible();
    await expect.element(list.getByRole("listitem")).toHaveLength(1);
    await expect.element(list.getByText("Current")).toBeVisible();
  });
});
