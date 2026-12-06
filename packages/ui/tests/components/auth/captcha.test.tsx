import * as React from "react";
import { describe, expect, it } from "vite-plus/test";

import type { CaptchaOptions } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/** A stand-in for Turnstile: a button that hands over a token, and counts its mounts. */
function fakeWidget(token: string) {
  const mounts = { count: 0 };
  const widget: CaptchaOptions["widget"] = ({ onToken }) => {
    React.useEffect(() => {
      mounts.count++;
    }, []);
    return (
      <button onClick={() => onToken(token)} type="button">
        I'm human
      </button>
    );
  };
  return { widget, mounts };
}

describe("captcha", () => {
  it("needs the check before signing in, and sends its token", async () => {
    const fake = createFakeAuthClient({ users: [ada], captchaToken: "good" });
    const { widget } = fakeWidget("good");
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
      fake,
      captcha: { widget },
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password").fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.element(screen.getByText("Complete the check to continue.")).toBeVisible();

    await screen.getByRole("button", { name: "I'm human" }).click();
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.poll(pathname).toBe("/billing");
  });

  it("shows the server's refusal and a new widget for the next try", async () => {
    const fake = createFakeAuthClient({ users: [ada], captchaToken: "good" });
    const { widget, mounts } = fakeWidget("bad");
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake,
      captcha: { widget },
    });
    await screen.getByLabelText("Name").fill("Grace");
    await screen.getByLabelText("Email").fill("grace@example.com");
    await screen.getByLabelText("Password").fill("compiler-1952");
    await screen.getByRole("button", { name: "I'm human" }).click();
    await screen.getByRole("button", { name: "Create account" }).click();

    await expect.element(screen.getByText("The check didn't pass. Try again.")).toBeVisible();
    await expect.poll(() => mounts.count).toBe(2);
  });

  it("guards forgot password too", async () => {
    const fake = createFakeAuthClient({ users: [ada], captchaToken: "good" });
    const { widget } = fakeWidget("good");
    const { screen } = await renderWithAuth(null, {
      path: "/auth/forgot-password",
      fake,
      captcha: { widget },
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "I'm human" }).click();
    await screen.getByRole("button", { name: "Send reset link" }).click();
    await expect.element(screen.getByRole("heading", { name: "Check your email" })).toBeVisible();
    expect(fake.lastToken(ada.email, "reset-password")).toBeDefined();
  });

  it("is absent without the option", async () => {
    const { screen } = await renderWithAuth(null, { path: "/auth/sign-in" });
    await expect.element(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
    expect(screen.getByRole("button", { name: "I'm human" }).query()).toBeNull();
  });
});
