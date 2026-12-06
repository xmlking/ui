import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { passkeyPlugin } from "@/registry/ui-sdk/components/auth/passkey/passkey";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

describe("passkeyPlugin", () => {
  it("signs in with a passkey", async () => {
    const fake = createFakeAuthClient({ users: [{ ...ada, passkeys: ["MacBook"] }] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
      fake,
      plugins: [passkeyPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Sign in with a passkey" }).click();
    await expect.poll(pathname).toBe("/billing");
  });

  it("explains a passkey sign in that fails", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake,
      plugins: [passkeyPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Sign in with a passkey" }).click();
    await expect.element(toasts().getByText("No passkey for this site was found.")).toBeVisible();
  });

  it("adds and removes passkeys from the security tab", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, passkeys: ["MacBook"] }],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [passkeyPlugin(fake)],
    });
    const passkeys = screen.getByRole("list", { name: "Passkeys" });
    await expect.element(passkeys.getByText("MacBook")).toBeVisible();

    await screen.getByRole("button", { name: "Add a passkey" }).click();
    await expect.element(toasts().getByText("Passkey added.")).toBeVisible();
    // Named after this browser, like "Chrome on macOS".
    await expect.element(passkeys.getByRole("listitem")).toHaveLength(2);

    await passkeys.getByRole("button", { name: "Remove MacBook" }).click();
    await expect.element(toasts().getByText("Removed MacBook.")).toBeVisible();
    await expect.element(passkeys.getByRole("listitem")).toHaveLength(1);
  });

  it("renames a passkey in place", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, passkeys: ["MacBook"] }],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [passkeyPlugin(fake)],
    });
    const passkeys = screen.getByRole("list", { name: "Passkeys" });
    await passkeys.getByRole("button", { name: "Rename MacBook" }).click();
    const name = passkeys.getByRole("textbox", { name: "Name" });
    await expect.element(name).toHaveValue("MacBook");

    await name.fill(" ");
    await passkeys.getByRole("button", { name: "Save" }).click();
    await expect.element(passkeys.getByText("Give it a name.")).toBeVisible();

    await name.fill("Work laptop");
    await passkeys.getByRole("button", { name: "Save" }).click();
    await expect.element(toasts().getByText("Renamed to Work laptop.")).toBeVisible();
    await expect.element(passkeys.getByText("Work laptop")).toBeVisible();
    expect(passkeys.getByRole("textbox").query()).toBeNull();
  });

  it("cancels a rename with Escape", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, passkeys: ["MacBook"] }],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [passkeyPlugin(fake)],
    });
    const passkeys = screen.getByRole("list", { name: "Passkeys" });
    await passkeys.getByRole("button", { name: "Rename MacBook" }).click();
    await passkeys.getByRole("textbox", { name: "Name" }).fill("Other");
    await userEvent.keyboard("{Escape}");
    await expect.element(passkeys.getByText("MacBook")).toBeVisible();
    expect(passkeys.getByRole("textbox").query()).toBeNull();
  });
});
