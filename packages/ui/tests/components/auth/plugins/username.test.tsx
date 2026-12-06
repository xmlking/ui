import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { usernamePlugin } from "@/registry/ui-sdk/components/auth/username/username";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = {
  name: "Ada Lovelace",
  email: "ada@example.com",
  password: "analytical-engine",
  username: "ada",
};

describe("usernamePlugin", () => {
  it("signs in with a username or an email", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
      fake,
      plugins: [usernamePlugin(fake)],
    });
    await screen.getByLabelText("Username or email").fill("ADA");
    await screen.getByLabelText("Password", { exact: true }).fill("wrong-password");
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.element(screen.getByText("That username and password don't match.")).toBeVisible();

    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.poll(pathname).toBe("/billing");

    await fake.signOut();
    const byEmail = await fake.signIn.email({ email: ada.email, password: ada.password });
    expect(byEmail.error).toBeNull();
  });

  it("checks the username while it's typed and signs up with it", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake,
      plugins: [usernamePlugin(fake)],
    });
    await screen.getByLabelText("Name").fill("Grace Hopper");
    await screen.getByLabelText("Email").fill("grace@example.com");
    const username = screen.getByLabelText("Username");
    await username.fill("Ada");
    await expect.element(screen.getByText("That username is taken. Try another.")).toBeVisible();

    await username.fill("grace");
    await expect
      .element(screen.getByText("That username is taken. Try another."))
      .not.toBeInTheDocument();
    await screen.getByLabelText("Password", { exact: true }).fill("compiler-1952");
    await screen.getByRole("button", { name: "Create account" }).click();

    await expect.poll(pathname).toBe("/");
    expect(
      (await fake.signIn.username({ username: "grace", password: "compiler-1952" })).error,
    ).toBeNull();
  });

  it("holds the username to the configured rules", async () => {
    const fake = createFakeAuthClient();
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake,
      plugins: [usernamePlugin(fake, { minLength: 4 })],
    });
    await screen.getByLabelText("Username").fill("a b");
    await screen.getByRole("button", { name: "Create account" }).click();
    await expect
      .element(
        screen.getByText("Use 4 to 30 letters, numbers, underscores or dots.", { exact: true }),
      )
      .toBeVisible();
  });

  it("changes the username on the Account tab, checking it as it's typed", async () => {
    const fake = createFakeAuthClient({
      users: [
        { ...ada, username: "ada" },
        { name: "Grace", email: "grace@example.com", password: "compiler-1952", username: "grace" },
      ],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      plugins: [usernamePlugin(fake)],
    });
    const username = screen.getByRole("textbox", { name: "Username" });
    await expect.element(username).toHaveValue("ada");

    await username.fill("grace");
    await expect.element(screen.getByText("That username is taken. Try another.")).toBeVisible();

    await username.fill("countess");
    await expect
      .element(screen.getByText("That username is taken. Try another."))
      .not.toBeInTheDocument();
    await screen.getByRole("heading", { name: "Username" }).click();
    await page.getByRole("button", { name: "Save" }).nth(1).click();
    await expect.element(page.getByText("Username saved.")).toBeVisible();
    expect(
      ((await fake.getSession()).data?.user as { username?: string } | undefined)?.username,
    ).toBe("countess");
  });
});
