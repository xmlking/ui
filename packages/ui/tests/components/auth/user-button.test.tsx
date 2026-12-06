import { describe, expect, it } from "vite-plus/test";

import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import { DropdownMenuItem } from "@/registry/ui-sdk/components/ui/dropdown-menu";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

describe("UserButton", () => {
  it("offers sign in and sign up when signed out", async () => {
    const { screen, pathname } = await renderWithAuth(<UserButton />, {
      path: "/billing?redirect=/billing",
    });
    await screen.getByRole("button", { name: "Account" }).click();
    await expect.element(screen.getByRole("menuitem", { name: "Sign up" })).toBeVisible();

    await screen.getByRole("menuitem", { name: "Sign in" }).click();
    await expect.poll(pathname).toBe("/auth/sign-in");
  });

  it("shows the user, their settings and extra items, and signs out", async () => {
    const { screen, client, pathname } = await renderWithAuth(
      <UserButton>
        <DropdownMenuItem>Billing</DropdownMenuItem>
      </UserButton>,
      { fake: { users: [ada], signedInAs: ada.email } },
    );
    const trigger = screen.getByRole("button", { name: /Ada Lovelace/ });
    await expect.element(trigger).toHaveTextContent(`ALAda Lovelace${ada.email}`);

    await trigger.click();
    await expect
      .element(screen.getByRole("menuitem", { name: "Settings" }))
      .toHaveAttribute("href", "/settings/account");
    await expect.element(screen.getByRole("menuitem", { name: "Billing" })).toBeVisible();

    await screen.getByRole("menuitem", { name: "Sign out" }).click();
    await expect.poll(pathname).toBe("/auth/sign-in");
    expect((await client.getSession()).data).toBeNull();
    await expect.element(screen.getByRole("button", { name: "Account" })).toBeVisible();
  });

  it("names the avatar-only trigger after the user", async () => {
    const { screen } = await renderWithAuth(<UserButton size="icon" />, {
      fake: { users: [ada], signedInAs: ada.email },
    });
    await expect.element(screen.getByRole("button", { name: "Ada Lovelace" })).toBeVisible();
  });
});
