import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { emailOtpPlugin } from "@/registry/ui-sdk/components/auth/email-otp/email-otp";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

async function typeCode(code: string | undefined) {
  await page.getByLabelText("Code").click();
  await userEvent.keyboard(`${"{Backspace}".repeat(6)}${code ?? ""}`);
}

describe("emailOtpPlugin({ verifyEmail })", () => {
  it("verifies the email with a code after signing up", async () => {
    const fake = createFakeAuthClient({
      requireEmailVerification: true,
      emailVerificationOtp: true,
    });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake,
      emailAndPassword: { requireEmailVerification: true },
      plugins: [emailOtpPlugin(fake, { verifyEmail: true })],
    });
    await screen.getByLabelText("Name").fill("Ada Lovelace");
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password").fill(ada.password);
    await screen.getByRole("button", { name: "Create account" }).click();

    await expect.poll(pathname).toBe("/auth/verify-email");
    await expect.element(screen.getByText(`We sent a 6-digit code to ${ada.email}.`)).toBeVisible();
    await typeCode("000000");
    await expect
      .element(screen.getByText("That code isn't right. Check it and try again."))
      .toBeVisible();

    await typeCode(fake.lastToken(ada.email, "verification-otp"));
    await expect.element(toasts().getByText("Email verified. Sign in to continue.")).toBeVisible();
    await expect.poll(pathname).toBe("/auth/sign-in");
  });

  it("asks for the email when it doesn't know it, then sends a code", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, emailVerified: false }],
      emailVerificationOtp: true,
    });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/verify-email",
      fake,
      plugins: [emailOtpPlugin(fake, { verifyEmail: true })],
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send code" }).click();
    await expect.element(screen.getByRole("button", { name: "Verify email" })).toBeVisible();
    expect(fake.lastToken(ada.email, "verification-otp")).toMatch(/^\d{6}$/);
  });
});

describe("emailOtpPlugin({ forgotPassword })", () => {
  it("resets the password with a code and a new password", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/forgot-password",
      fake,
      plugins: [emailOtpPlugin(fake, { forgotPassword: true })],
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send code" }).click();
    await expect.element(screen.getByLabelText("New password")).toBeVisible();

    await typeCode(fake.lastToken(ada.email, "reset-password-otp"));
    await screen.getByLabelText("New password").fill("difference-engine");
    await screen.getByRole("button", { name: "Reset password" }).click();

    await expect
      .element(toasts().getByText("Your password is reset. Sign in with your new password."))
      .toBeVisible();
    await expect.poll(pathname).toBe("/auth/sign-in");
    expect(
      (await fake.signIn.email({ email: ada.email, password: "difference-engine" })).error,
    ).toBeNull();
  });

  it("keeps the link flow without the option", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/forgot-password",
      fake,
      plugins: [emailOtpPlugin(fake)],
    });
    await expect.element(screen.getByRole("button", { name: "Send reset link" })).toBeVisible();
  });
});

describe("emailOtpPlugin({ changeEmail })", () => {
  it("takes the Email card's place and changes the email with a code", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      plugins: [emailOtpPlugin(fake, { changeEmail: true })],
    });
    await expect.element(screen.getByRole("heading", { name: "Email" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Change email" }).query()).toBeNull();

    await screen.getByLabelText("New email").fill("ada@analytical.example");
    await screen.getByRole("button", { name: "Send code" }).click();
    await expect
      .element(screen.getByText("Enter the 6-digit code we sent to ada@analytical.example."))
      .toBeVisible();
    await typeCode(fake.lastToken("ada@analytical.example", "change-email-otp"));

    await expect.element(toasts().getByText("Email changed.")).toBeVisible();
    expect((await fake.getSession()).data?.user.email).toBe("ada@analytical.example");
    await expect.element(screen.getByText("ada@analytical.example")).toBeVisible();
  });
});
