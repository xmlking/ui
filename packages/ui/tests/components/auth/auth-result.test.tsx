import { describe, expect, it } from "vite-plus/test";

import { inboxFor } from "@/registry/ui-sdk/components/auth/open-inbox-button";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

describe("AuthError", () => {
  it("explains better-auth's error code, else what the server said", async () => {
    const { screen } = await renderWithAuth(null, { path: "/auth/error?error=state_mismatch" });
    await expect
      .element(screen.getByRole("heading", { name: "Something went wrong" }))
      .toBeVisible();
    await expect.element(screen.getByText("Your sign in timed out. Try again.")).toBeVisible();
    await expect
      .element(screen.getByRole("link", { name: "Sign in" }))
      .toHaveAttribute("href", "/auth/sign-in");
  });

  it("falls back to the description, then to a generic message", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/error?error=odd_thing&error_description=The+provider+is+down",
    });
    await expect.element(screen.getByText("The provider is down")).toBeVisible();
  });
});

describe("AuthCallback", () => {
  it("continues to the redirect, signed in", async () => {
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/callback?redirect=/billing",
      fake: { users: [ada], signedInAs: ada.email },
    });
    await expect.poll(pathname).toBe("/billing");
    expect(screen.getByText("You're all set").query()).toBeNull();
  });

  it("shows the error a link came back with", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/callback?error=INVALID_TOKEN&redirect=/billing",
    });
    await expect.element(screen.getByText("This link is invalid or has expired.")).toBeVisible();
  });

  it("goes nowhere off the site", async () => {
    const { router } = await renderWithAuth(null, {
      path: "/auth/callback?redirect=//evil.example",
    });
    await expect.poll(() => router.state.location.pathname).toBe("/");
  });
});

describe("AuthRedirect", () => {
  it("signs a signed-out visitor in first, and comes back to the redirect view", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen, pathname, search } = await renderWithAuth(null, {
      path: "/auth/redirect?redirect=/api/export",
      fake,
    });
    await expect.poll(pathname).toBe("/auth/sign-in");
    expect(new URLSearchParams(search()).get("redirect")).toBe(
      "/auth/redirect?redirect=%2Fapi%2Fexport",
    );
    await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible();
  });
});

describe("inboxFor", () => {
  it("knows the big webmail inboxes, country domains too", () => {
    expect(inboxFor("ada@gmail.com")?.name).toBe("Gmail");
    expect(inboxFor("Ada@GoogleMail.com")?.name).toBe("Gmail");
    expect(inboxFor("ada@hotmail.fr")?.name).toBe("Outlook");
    expect(inboxFor("ada@yahoo.co.uk")?.name).toBe("Yahoo Mail");
    expect(inboxFor("ada@icloud.com")?.name).toBe("iCloud Mail");
    expect(inboxFor("ada@example.com")).toBeUndefined();
    expect(inboxFor("not an email")).toBeUndefined();
  });

  it("links the check-your-email screens to the inbox", async () => {
    const fake = createFakeAuthClient({ users: [{ ...ada, email: "ada@outlook.com" }] });
    const { screen } = await renderWithAuth(null, { path: "/auth/forgot-password", fake });
    await screen.getByLabelText("Email").fill("ada@outlook.com");
    await screen.getByRole("button", { name: "Send reset link" }).click();
    const open = screen.getByRole("link", { name: "Open Outlook" });
    await expect.element(open).toHaveAttribute("target", "_blank");
    await expect.element(open).toHaveAttribute("rel", "noopener noreferrer");
  });

  it("offers nothing for other domains", async () => {
    const fake = createFakeAuthClient({ users: [ada] });
    const { screen } = await renderWithAuth(null, { path: "/auth/forgot-password", fake });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByRole("button", { name: "Send reset link" }).click();
    await expect.element(screen.getByRole("heading", { name: "Check your email" })).toBeVisible();
    expect(screen.getByRole("link", { name: /^Open / }).query()).toBeNull();
  });
});
