import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

describe("DeleteAccountCard", () => {
  it("is hidden unless the app turns it on", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake: { users: [ada], signedInAs: ada.email },
    });
    await expect.element(screen.getByRole("heading", { name: "Name" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Delete account" }).query()).toBeNull();
  });

  it("asks for the password, then deletes the account and signs out", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      deleteUser: true,
    });
    await screen.getByRole("button", { name: "Delete account" }).click();
    await expect.element(screen.getByText("Delete your account?")).toBeVisible();

    await screen.getByLabelText("Your password").fill("not-it");
    await screen.getByRole("button", { name: "Delete my account" }).click();
    await expect.element(screen.getByText("That password is incorrect.")).toBeVisible();
    expect(fake.hasUser(ada.email)).toBe(true);

    await screen.getByLabelText("Your password").fill(ada.password);
    await screen.getByRole("button", { name: "Delete my account" }).click();
    await expect.element(toasts().getByText("Your account is deleted.")).toBeVisible();
    await expect.poll(pathname).toBe("/auth/sign-in");
    expect(fake.hasUser(ada.email)).toBe(false);
  });

  it("can be cancelled", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake: { users: [ada], signedInAs: ada.email },
      deleteUser: true,
    });
    await screen.getByRole("button", { name: "Delete account" }).click();
    await screen.getByRole("button", { name: "Cancel" }).click();
    expect(screen.getByLabelText("Your password").query()).toBeNull();
    await expect.element(screen.getByRole("button", { name: "Delete account" })).toBeVisible();
  });

  it("says to check the inbox when the server emails a link first", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, email: "ada@gmail.com" }],
      signedInAs: "ada@gmail.com",
      deleteAccountVerification: true,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      deleteUser: true,
    });
    await screen.getByRole("button", { name: "Delete account" }).click();
    await screen.getByLabelText("Your password").fill(ada.password);
    await screen.getByRole("button", { name: "Delete my account" }).click();

    await expect
      .element(screen.getByText("We sent a link to ada@gmail.com", { exact: false }))
      .toBeVisible();
    await expect.element(screen.getByRole("link", { name: "Open Gmail" })).toBeVisible();
    const token = fake.lastToken("ada@gmail.com", "delete-account");
    expect(token).toBeDefined();
    expect(fake.hasUser("ada@gmail.com")).toBe(true);
    expect(fake.openDeleteLink(token!)).toBe(true);
    expect(fake.hasUser("ada@gmail.com")).toBe(false);
  });

  it("asks an account without a password to sign in again first", async () => {
    const fake = createFakeAuthClient({
      users: [{ name: "Ada", email: ada.email, providers: ["github"] }],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      deleteUser: true,
    });
    await screen.getByRole("button", { name: "Delete account" }).click();
    expect(screen.getByLabelText("Your password").query()).toBeNull();
    await screen.getByRole("button", { name: "Delete my account" }).click();

    const prompt = screen.getByRole("region", { name: "Confirm it's you" });
    await expect.element(prompt.getByRole("link", { name: "Sign in again" })).toBeVisible();
    expect(fake.hasUser(ada.email)).toBe(true);
  });
});
