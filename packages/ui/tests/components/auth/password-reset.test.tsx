import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

describe("ForgotPassword and ResetPassword", () => {
  it("emails a link, then sets the new password from it", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, router, pathname } = await renderWithAuth(null, {
      path: "/auth/forgot-password",
      fake,
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send reset link" }).click();

    await expect.element(screen.getByRole("heading", { name: "Check your email" })).toBeVisible();
    await expect
      .element(screen.getByText(`If ${ada.email} has an account`, { exact: false }))
      .toBeVisible();
    await expect.element(screen.getByRole("button", { name: /Send again in/ })).toBeDisabled();

    await router.navigate({ href: `/auth/reset-password?token=${fake.lastToken(ada.email)}` });
    await screen.getByLabelText("New password").fill("difference-engine");
    await screen.getByRole("button", { name: "Reset password" }).click();

    await expect.poll(pathname).toBe("/auth/sign-in");
    await expect
      .element(
        page
          .getByRole("region", { name: "Notifications" })
          .getByText("Your password is reset. Sign in with your new password."),
      )
      .toBeVisible();
    const signIn = await fake.signIn.email({ email: ada.email, password: "difference-engine" });
    expect(signIn.error).toBeNull();
  });

  it("offers a new link for a missing, failed or used token", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, router } = await renderWithAuth(null, {
      path: "/auth/reset-password",
      fake,
    });
    const expired = screen.getByRole("heading", { name: "This link has expired" });
    await expect.element(expired).toBeVisible();
    await expect
      .element(screen.getByRole("link", { name: "Send a new link" }))
      .toHaveAttribute("href", "/auth/forgot-password");

    await router.navigate({ href: "/auth/reset-password?error=INVALID_TOKEN" });
    await expect.element(expired).toBeVisible();

    await router.navigate({ href: "/auth/reset-password?token=used-up" });
    await screen.getByLabelText("New password").fill("difference-engine");
    await screen.getByRole("button", { name: "Reset password" }).click();
    await expect.element(expired).toBeVisible();
  });
});
