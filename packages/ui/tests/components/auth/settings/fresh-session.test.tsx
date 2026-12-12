import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { passkeyPlugin } from "@/registry/ui-sdk/components/auth/passkey/passkey";
import { twoFactorPlugin } from "@/registry/ui-sdk/components/auth/two-factor/two-factor";
import {
  rememberReauthenticatingUser,
  takeReauthenticatingUser,
} from "@/registry/ui-sdk/lib/auth/paths";
import { createFakeAuthClient, FAKE_TOTP_CODE } from "@/registry/ui-sdk/testing/fake-auth-client";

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
      .toHaveAttribute("href", "/auth/sign-in?redirect=%2Fsettings%2Fsecurity&reauth=1");

    await prompt.getByRole("button", { name: "Use a passkey" }).click();
    await expect.element(screen.getByRole("table", { name: "Sessions" })).toBeVisible();
  });

  it("signs in again from the sign in page, which says why, and comes back to retry", async () => {
    const fake = createFakeAuthClient({
      users: [{ name: "Ada", email: ada.email, providers: ["github"] }],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      socialProviders: ["github"],
    });
    const prompt = screen.getByRole("region", { name: "Confirm it's you" }).first();
    await prompt.getByRole("link", { name: "Sign in again" }).click();

    await expect.poll(pathname).toBe("/auth/sign-in");
    await expect.element(page.getByTestId("reauthenticate-notice")).toBeVisible();
    await screen.getByRole("button", { name: /GitHub/ }).click();

    await expect.poll(pathname).toBe("/settings/security");
    // The new session is fresh, so the card that asked now shows the devices.
    await expect.element(screen.getByRole("table", { name: "Sessions" })).toBeVisible();
    expect(page.getByTestId("reauthenticate-notice").query()).toBeNull();
    // Same account: no warning, and nothing left remembered.
    expect(otherAccount().query()).toBeNull();
    expect(takeReauthenticatingUser()).toBeNull();
  });
});

const otherAccount = () => page.getByTestId("reauthenticate-other-account");

describe("Signing in again as someone else", () => {
  const githubAda = { name: "Ada", email: ada.email, providers: ["github"] };

  it("warns on the way back when another sign-in method signed in a different account", async () => {
    const fake = createFakeAuthClient({
      users: [githubAda],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      socialProviders: ["github", "google"],
    });
    const prompt = screen.getByRole("region", { name: "Confirm it's you" }).first();
    await prompt.getByRole("link", { name: "Sign in again" }).click();
    await expect.element(page.getByTestId("reauthenticate-notice")).toBeVisible();
    // Google isn't linked to Ada: the fake signs in a new account with it.
    await screen.getByRole("button", { name: /Google/ }).click();

    await expect.poll(pathname).toBe("/settings/security");
    await expect.element(otherAccount()).toBeVisible();
    await expect
      .element(otherAccount().getByText("google@example.com", { exact: false }))
      .toBeVisible();
    expect(takeReauthenticatingUser()).toBeNull();
  });

  it("still checks after the two-factor step", async () => {
    rememberReauthenticatingUser("the-account-being-confirmed");
    const fake = createFakeAuthClient({ users: [{ ...ada, twoFactor: true }] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=%2Fsettings%2Fsecurity&reauth=1",
      fake,
      plugins: [twoFactorPlugin(fake)],
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.poll(pathname).toBe("/auth/two-factor");
    await screen.getByLabelText("Code").click();
    await userEvent.keyboard(FAKE_TOTP_CODE);

    await expect.poll(pathname).toBe("/settings/security");
    await expect.element(otherAccount()).toBeVisible();
    expect(takeReauthenticatingUser()).toBeNull();
  });

  it("doesn't warn without a remembered account, like in a new tab", async () => {
    const fake = createFakeAuthClient({
      users: [githubAda],
      signedInAs: ada.email,
      staleSession: true,
    });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=%2Fsettings%2Fsecurity&reauth=1",
      fake,
      socialProviders: ["github", "google"],
    });
    await screen.getByRole("button", { name: /Google/ }).click();
    await expect.poll(pathname).toBe("/settings/security");
    await expect.element(screen.getByRole("table", { name: "Sessions" })).toBeVisible();
    expect(otherAccount().query()).toBeNull();
  });
});
