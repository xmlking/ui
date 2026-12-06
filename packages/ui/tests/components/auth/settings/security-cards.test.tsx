import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { describeDevice } from "@/registry/ui-sdk/components/auth/settings/sessions-card";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });
const FIREFOX_LINUX = "Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0";
const SAFARI_IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1";

describe("ChangePasswordCard", () => {
  it("checks the current password, then changes it and signs out other devices", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, otherSessions: [FIREFOX_LINUX] }],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, { path: "/settings/security", fake });
    const sessions = screen.getByRole("table", { name: "Sessions" });
    await expect.element(sessions.getByRole("row")).toHaveLength(3);

    await screen.getByLabelText("Current password").fill("not-it");
    await screen.getByLabelText("New password").fill("difference-engine");
    await screen.getByRole("button", { name: "Change password" }).click();
    await expect.element(screen.getByText("That password is incorrect.")).toBeVisible();

    await screen.getByLabelText("Current password").fill(ada.password);
    await screen.getByRole("button", { name: "Change password" }).click();
    await expect.element(toasts().getByText("Password changed.")).toBeVisible();
    await expect.element(sessions.getByRole("row")).toHaveLength(2);
    await expect.element(screen.getByLabelText("Current password")).toHaveValue("");
  });

  it("offers to set a password when the account has none", async () => {
    const fake = createFakeAuthClient({
      users: [{ name: "Ada", email: ada.email, providers: ["github"] }],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, { path: "/settings/security", fake });
    await screen.getByRole("button", { name: "Email me a link" }).click();
    await expect
      .element(toasts().getByText(`Check ${ada.email} for a link to set your password.`))
      .toBeVisible();
    expect(fake.lastToken(ada.email, "reset-password")).toBeDefined();
  });
});

describe("SessionsCard", () => {
  it("names each device and signs out one, or all the others", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake: {
        users: [{ ...ada, otherSessions: [FIREFOX_LINUX, SAFARI_IPHONE] }],
        signedInAs: ada.email,
      },
    });
    const sessions = screen.getByRole("table", { name: "Sessions" });
    await expect.element(sessions.getByText("Firefox on Linux")).toBeVisible();
    await expect.element(sessions.getByText("Safari on iOS")).toBeVisible();
    await expect.element(sessions.getByText("This device")).toBeVisible();
    // This device signs out from the user menu instead.
    await expect.element(sessions.getByRole("button")).toHaveLength(2);

    await sessions.getByRole("button", { name: "Sign out Firefox on Linux" }).click();
    await expect.element(toasts().getByText("Signed out Firefox on Linux.")).toBeVisible();
    await expect.element(sessions.getByRole("row")).toHaveLength(3);

    await screen.getByRole("button", { name: "Sign out other devices" }).click();
    await expect.element(sessions.getByRole("row")).toHaveLength(2);
    expect(screen.getByRole("button", { name: "Sign out other devices" }).query()).toBeNull();
  });

  it("describes common user agents", () => {
    expect(describeDevice(FIREFOX_LINUX)).toEqual({
      browser: "Firefox",
      os: "Linux",
      mobile: false,
    });
    expect(describeDevice(SAFARI_IPHONE)).toEqual({ browser: "Safari", os: "iOS", mobile: true });
    expect(
      describeDevice(
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0",
      ),
    ).toMatchObject({ browser: "Edge", os: "Windows" });
    expect(describeDevice("curl/8.7.1")).toBeUndefined();
  });
});

describe("LinkedAccountsCard", () => {
  it("connects and disconnects providers, but keeps the last way to sign in", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      socialProviders: ["github", "google"],
      fake: {
        users: [{ name: "Ada", email: ada.email, providers: ["github"] }],
        signedInAs: ada.email,
      },
    });
    const accounts = screen.getByRole("list", { name: "Connected accounts" });
    await expect.element(accounts.getByText("Connected")).toBeVisible();

    await accounts.getByRole("button", { name: "Disconnect GitHub" }).click();
    await expect
      .element(toasts().getByText("You can't unlink your only way to sign in."))
      .toBeVisible();

    await accounts.getByRole("button", { name: "Connect Google" }).click();
    await expect.element(accounts.getByRole("button", { name: "Disconnect Google" })).toBeVisible();

    await accounts.getByRole("button", { name: "Disconnect GitHub" }).click();
    await expect.element(toasts().getByText("Disconnected GitHub.")).toBeVisible();
    await expect.element(accounts.getByRole("button", { name: "Connect GitHub" })).toBeVisible();
  });

  it("is hidden without social providers", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake: { users: [ada], signedInAs: ada.email },
    });
    await expect.element(screen.getByRole("heading", { name: "Sessions" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Connected accounts" }).query()).toBeNull();
  });
});
