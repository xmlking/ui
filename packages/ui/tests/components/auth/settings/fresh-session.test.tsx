import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { passkeyPlugin } from "@/registry/ui-sdk/components/auth/passkey/passkey";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });
const FIREFOX_LINUX = "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0";

describe("FreshSessionPrompt", () => {
  it("asks for the password when the session is too old to list devices, then lists them", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, otherSessions: [FIREFOX_LINUX] }],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen } = await renderWithAuth(null, { path: "/settings/security", fake });
    const prompt = screen.getByRole("region", { name: "Confirm it's you" });
    await expect.element(prompt).toBeVisible();
    expect(screen.getByRole("table", { name: "Sessions" }).query()).toBeNull();

    await prompt.getByLabelText("Password").fill("not-it");
    await prompt.getByRole("button", { name: "Confirm" }).click();
    await expect.element(prompt.getByText("That email and password don't match.")).toBeVisible();

    await prompt.getByLabelText("Password").fill(ada.password);
    await prompt.getByRole("button", { name: "Confirm" }).click();
    // The old session, the other device and the new, fresh one.
    await expect
      .element(screen.getByRole("table", { name: "Sessions" }).getByRole("row"))
      .toHaveLength(4);
    expect(screen.getByRole("region", { name: "Confirm it's you" }).query()).toBeNull();
  });

  it("retries a disconnect once the user confirms, instead of showing an error", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, providers: ["github"] }],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      socialProviders: ["github"],
    });
    // The sessions card asks too; answer the one under GitHub.
    const accounts = screen.getByRole("list", { name: "Connected accounts" });
    await accounts.getByRole("button", { name: "Disconnect GitHub" }).click();
    const prompt = accounts.getByRole("region", { name: "Confirm it's you" });
    await prompt.getByLabelText("Password").fill(ada.password);
    await prompt.getByRole("button", { name: "Confirm" }).click();

    await expect.element(toasts().getByText("Disconnected GitHub.")).toBeVisible();
    expect(toasts().getByText("Confirm it's you to continue.").query()).toBeNull();
    await expect.element(accounts.getByRole("button", { name: "Connect GitHub" })).toBeVisible();
  });

  it("offers a passkey, or signing in again, to an account without a password", async () => {
    const fake = createFakeAuthClient({
      users: [{ name: "Ada", email: ada.email, providers: ["github"], passkeys: ["MacBook"] }],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [passkeyPlugin(fake)],
    });
    const prompt = screen.getByRole("region", { name: "Confirm it's you" });
    await expect
      .element(prompt.getByText("sign in again to continue", { exact: false }))
      .toBeVisible();
    expect(prompt.getByLabelText("Password").query()).toBeNull();
    await expect
      .element(prompt.getByRole("link", { name: "Sign in again" }))
      .toHaveAttribute("href", "/auth/sign-in?redirect=%2Fsettings%2Fsecurity");

    await prompt.getByRole("button", { name: "Use a passkey" }).click();
    await expect.element(screen.getByRole("table", { name: "Sessions" })).toBeVisible();
  });
});
