import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

const notifications = () => page.getByRole("region", { name: "Notifications" });

describe("SignIn", () => {
  it("signs in and goes back to the page in `redirect`", async () => {
    const { screen, client, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
      fake: { users: [ada] },
    });
    await expect.element(screen.getByRole("heading", { name: "Sign in" })).toBeVisible();

    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect.poll(pathname).toBe("/billing");
    expect((await client.getSession()).data?.user.email).toBe(ada.email);
  });

  it("never redirects off the site", async () => {
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=//evil.example/steal",
      fake: { users: [ada] },
      redirectTo: "/home",
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect.poll(pathname).toBe("/home");
  });

  it("checks the fields before it sends anything", async () => {
    const { screen } = await renderWithAuth(null, { path: "/auth/sign-in" });
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect.element(screen.getByText("Enter your email.")).toBeVisible();
    await expect.element(screen.getByText("Enter your password.")).toBeVisible();

    // The button stays disabled until every flagged field changes.
    await screen.getByLabelText("Email").fill("ada@");
    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();
    await expect.element(screen.getByText("Enter a valid email address.")).toBeVisible();
  });

  it("shows a failed sign in on the form, not as a toast, until the user edits it", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake: { users: [ada] },
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password", { exact: true }).fill("wrong-password");
    await screen.getByRole("button", { name: "Sign in" }).click();

    const alert = screen
      .getByRole("alert")
      .filter({ hasText: "That email and password don't match." });
    await expect.element(alert).toBeVisible();
    expect(notifications().query()?.textContent ?? "").not.toContain("don't match");

    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await expect.element(alert).not.toBeInTheDocument();
    await expect.element(screen.getByRole("button", { name: "Sign in" })).toBeEnabled();
  });

  it("sends an unverified user to verify their email", async () => {
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      fake: { users: [{ ...ada, emailVerified: false }], requireEmailVerification: true },
    });
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password", { exact: true }).fill(ada.password);
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect.poll(pathname).toBe("/auth/verify-email");
    await expect
      .element(screen.getByText(`We sent a link to ${ada.email}. Open it to verify your email.`))
      .toBeVisible();
  });

  it("keeps `redirect` when the user switches to sign up", async () => {
    const { screen, pathname, search } = await renderWithAuth(null, {
      path: "/auth/sign-in?redirect=/billing",
    });
    const signUp = screen.getByRole("link", { name: "Sign up" });
    await expect.element(signUp).toHaveAttribute("href", "/auth/sign-up?redirect=%2Fbilling");

    await signUp.click();
    await expect.poll(pathname).toBe("/auth/sign-up");
    expect(search()).toContain("redirect=%2Fbilling");
    await expect.element(screen.getByRole("heading", { name: "Create an account" })).toBeVisible();
  });

  it("shows remember me and forgot password as configured", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      emailAndPassword: { rememberMe: true, forgotPassword: false },
    });
    await expect.element(screen.getByRole("checkbox", { name: "Remember me" })).toBeVisible();
    expect(screen.getByRole("link", { name: "Forgot your password?" }).query()).toBeNull();
  });

  it("signs in with a social provider and explains a failed one", async () => {
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-in?error=access_denied&redirect=/billing",
      socialProviders: ["github"],
    });
    await expect
      .element(screen.getByRole("alert").filter({ hasText: "Couldn't sign in with that account." }))
      .toBeVisible();

    await screen.getByRole("button", { name: "Continue with GitHub" }).click();
    await expect.poll(pathname).toBe("/billing");
  });

  it("renders a social-only sign in without the email form", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      emailAndPassword: { enabled: false },
      socialProviders: ["github", "google", "microsoft"],
    });
    for (const name of ["GitHub", "Google", "Microsoft"]) {
      await expect.element(screen.getByRole("button", { name, exact: true })).toBeVisible();
    }
    expect(screen.getByLabelText("Email").query()).toBeNull();
    expect(screen.getByText("or", { exact: true }).query()).toBeNull();
  });

  it("adds the sign-in methods of plugins", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-in",
      plugins: [
        {
          id: "passkey",
          signInMethods: [() => <button type="button">Sign in with a passkey</button>],
        },
      ],
    });
    await expect
      .element(screen.getByRole("button", { name: "Sign in with a passkey" }))
      .toBeVisible();
  });
});
