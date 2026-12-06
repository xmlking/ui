import { describe, expect, it } from "vite-plus/test";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

async function fillSignUp(
  screen: Awaited<ReturnType<typeof renderWithAuth>>["screen"],
  { name, email, password }: typeof ada,
) {
  await screen.getByLabelText("Name").fill(name);
  await screen.getByLabelText("Email").fill(email);
  await screen.getByLabelText("Password", { exact: true }).fill(password);
  await screen.getByRole("button", { name: "Create account" }).click();
}

describe("SignUp", () => {
  it("creates the account, signs in and goes to `redirect`", async () => {
    const { screen, client, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up?redirect=/welcome",
    });
    await fillSignUp(screen, ada);

    await expect.poll(pathname).toBe("/welcome");
    expect((await client.getSession()).data?.user.name).toBe(ada.name);
  });

  it("holds the password to minPasswordLength before sending it", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      emailAndPassword: { minPasswordLength: 12 },
    });
    await fillSignUp(screen, { ...ada, password: "too-short" });

    await expect.element(screen.getByText("Use at least 12 characters.")).toBeVisible();
  });

  it("puts a taken email on the email field", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake: { users: [ada] },
    });
    await fillSignUp(screen, ada);

    await expect
      .element(screen.getByText("An account with that email already exists."))
      .toBeVisible();
    await expect.element(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
  });

  it("asks for verification when the server requires it", async () => {
    const { screen, client, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake: { requireEmailVerification: true },
      emailAndPassword: { requireEmailVerification: true },
    });
    await fillSignUp(screen, ada);

    await expect.poll(pathname).toBe("/auth/verify-email");
    expect(client.lastToken(ada.email, "verification")).toBeDefined();
    // The email was just sent, so resending waits.
    await expect.element(screen.getByRole("button", { name: /Resend in \d+s/ })).toBeDisabled();
  });
});
