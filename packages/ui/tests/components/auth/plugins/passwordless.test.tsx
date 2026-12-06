import { describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { emailOtpPlugin } from "@/registry/ui-sdk/components/auth/email-otp/email-otp";
import { magicLinkPlugin } from "@/registry/ui-sdk/components/auth/magic-link/magic-link";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

describe("magicLinkPlugin", () => {
  it("adds a button to sign in, and emails the link from its view", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
      fake,
      plugins: [magicLinkPlugin(fake)],
    });
    await screen.getByRole("link", { name: "Email me a sign-in link" }).click();
    await expect.poll(pathname).toBe("/auth/magic-link");

    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send link" }).click();

    await expect.element(screen.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expect.element(screen.getByRole("button", { name: /Send again in/ })).toBeDisabled();
    expect(fake.lastToken(ada.email, "magic-link")).toBeDefined();
    await expect
      .element(screen.getByRole("link", { name: "Sign in with a password" }))
      .toHaveAttribute("href", "/auth/sign-in?redirect=%2Fbilling");
  });
});

describe("emailOtpPlugin", () => {
  it("emails a code and signs in once it's typed", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/email-otp?redirect=/billing",
      fake,
      plugins: [emailOtpPlugin(fake)],
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send code" }).click();
    await expect.element(screen.getByRole("heading", { name: "Enter your code" })).toBeVisible();

    await screen.getByLabelText("Code").click();
    await userEvent.keyboard("000000");
    await expect
      .element(screen.getByText("That code isn't right. Check it and try again."))
      .toBeVisible();

    await screen.getByLabelText("Code").click();
    await userEvent.keyboard(
      `${"{Backspace}".repeat(6)}${fake.lastToken(ada.email, "sign-in-otp")}`,
    );
    // A full code submits itself.
    await expect.poll(pathname).toBe("/billing");
    expect((await fake.getSession()).data?.user.email).toBe(ada.email);
  });

  it("can resend after the cooldown and go back to change the email", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/email-otp",
      fake,
      plugins: [emailOtpPlugin(fake)],
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send code" }).click();
    await expect.element(screen.getByRole("button", { name: /Send a new code in/ })).toBeDisabled();

    await screen.getByRole("button", { name: "Use another email" }).click();
    await expect
      .element(screen.getByRole("heading", { name: "Sign in with a code" }))
      .toBeVisible();
    expect(toasts().query()?.textContent ?? "").toBe("");
  });
});
