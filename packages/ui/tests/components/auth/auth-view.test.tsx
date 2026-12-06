import { describe, expect, it } from "vite-plus/test";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

describe("AuthView", () => {
  it("signs out at sign-out and lands on sign in", async () => {
    const { screen, client, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-out",
      fake: { users: [ada], signedInAs: ada.email },
    });
    await expect.poll(pathname).toBe("/auth/sign-in");
    await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible();
    expect((await client.getSession()).data).toBeNull();
  });

  it("sends password views to sign in when email and password is off", async () => {
    const { pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      emailAndPassword: { enabled: false },
      socialProviders: ["github"],
    });
    await expect.poll(pathname).toBe("/auth/sign-in");
  });

  it("lets a plugin add a view or replace one", async () => {
    const plugins = [
      {
        id: "magic-link",
        views: {
          "magic-link": () => <h1>Email me a link</h1>,
          "sign-up": () => <h1>Invite only</h1>,
        },
      },
    ];
    const added = await renderWithAuth(null, { path: "/auth/magic-link", plugins });
    await expect
      .element(added.screen.getByRole("heading", { name: "Email me a link" }))
      .toBeVisible();

    const replaced = await renderWithAuth(null, { path: "/auth/sign-up", plugins });
    await expect
      .element(replaced.screen.getByRole("heading", { name: "Invite only" }))
      .toBeVisible();
  });

  it("is the router's not-found for an unknown view", async () => {
    const { screen } = await renderWithAuth(null, { path: "/auth/nope" });
    await expect.element(screen.getByText("Not Found")).toBeVisible();
  });
});
