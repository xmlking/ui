import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { twoFactorPlugin } from "@/registry/ui-sdk/components/auth/two-factor/two-factor";
import { createFakeAuthClient, FAKE_TOTP_CODE } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

async function signInWithPassword(screen: Awaited<ReturnType<typeof renderWithAuth>>["screen"]) {
  await screen.getByLabelText("Email").fill(ada.email);
  await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
  await screen.getByRole("button", { name: "Sign in" }).click();
}

async function typeCode(
  screen: Awaited<ReturnType<typeof renderWithAuth>>["screen"],
  code: string,
) {
  await screen.getByLabelText("Code").click();
  await userEvent.keyboard(`${"{Backspace}".repeat(6)}${code}`);
}

describe("twoFactorPlugin at sign in", () => {
  it("asks for the authenticator code before finishing the sign in", async () => {
    const fake = createFakeAuthClient({ users: [{ ...ada, twoFactor: true }] });
    const { screen, pathname, search } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
      fake,
      plugins: [twoFactorPlugin(fake)],
    });
    await signInWithPassword(screen);
    await expect.poll(pathname).toBe("/auth/two-factor");
    expect(search()).toContain("redirect=%2Fbilling");
    expect((await fake.getSession()).data).toBeNull();

    await typeCode(screen, "000000");
    await expect
      .element(screen.getByText("That code isn't right. Check it and try again."))
      .toBeVisible();

    await typeCode(screen, FAKE_TOTP_CODE);
    await expect.poll(pathname).toBe("/billing");
    expect((await fake.getSession()).data?.user.email).toBe(ada.email);
  });

  it("takes an emailed code or a backup code instead", async () => {
    const fake = createFakeAuthClient({ users: [{ ...ada, twoFactor: true }] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake,
      plugins: [twoFactorPlugin(fake)],
    });
    await signInWithPassword(screen);
    await screen.getByRole("button", { name: "Email me a code instead" }).click();
    await expect.element(toasts().getByText("We emailed you a code.")).toBeVisible();
    await expect.element(screen.getByText("Enter the code we emailed you.")).toBeVisible();

    await screen.getByRole("button", { name: "Use a backup code" }).click();
    const [backupCode] = fake.backupCodes(ada.email);
    await screen.getByLabelText("Backup code").fill(backupCode!);
    await screen.getByRole("button", { name: "Verify" }).click();
    await expect.poll(pathname).toBe("/");
    expect(fake.backupCodes(ada.email)).not.toContain(backupCode);
  });
});

describe("TwoFactorCard", () => {
  it("turns two-factor on with the QR code, shows backup codes, and turns it off", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/security",
      fake,
      plugins: [twoFactorPlugin(fake)],
    });
    await expect
      .element(screen.getByRole("heading", { name: /Two-factor authentication\s*Off/ }))
      .toBeVisible();

    await screen.getByRole("button", { name: "Turn on" }).click();
    await screen.getByLabelText("Password", { exact: true }).fill("wrong");
    await screen.getByRole("button", { name: "Continue" }).click();
    await expect.element(screen.getByText("That password is incorrect.")).toBeVisible();

    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Continue" }).click();
    await expect
      .element(screen.getByRole("img", { name: "QR code for your authenticator app" }))
      .toBeVisible();
    await expect.element(screen.getByText("Or enter this key: JBSWY3DPEHPK3PXP")).toBeVisible();

    await typeCode(screen, FAKE_TOTP_CODE);
    await screen.getByRole("button", { name: "Verify" }).click();
    const codes = screen.getByRole("list", { name: "Save your backup codes" });
    await expect.element(codes.getByRole("listitem")).toHaveLength(10);
    await screen.getByRole("button", { name: "Done" }).click();
    await expect
      .element(screen.getByRole("heading", { name: /Two-factor authentication\s*On/ }))
      .toBeVisible();

    await screen.getByRole("button", { name: "Turn off" }).click();
    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Turn off" }).click();
    await expect.element(toasts().getByText("Two-factor authentication is off.")).toBeVisible();
    await expect
      .element(screen.getByRole("heading", { name: /Two-factor authentication\s*Off/ }))
      .toBeVisible();
  });
});
