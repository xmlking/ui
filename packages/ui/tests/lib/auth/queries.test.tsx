import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import { useAuthMutation, useSession, useSessions } from "@/registry/ui-sdk/lib/auth/queries";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

function Who() {
  const session = useSession();
  if (session.isPending) return <output data-testid="probe">loading</output>;
  return (
    <output data-testid="probe">
      {session.data ? `signed in as ${session.data.user.name}` : "signed out"}
    </output>
  );
}

function SignInButton({
  password,
  ...options
}: { password: string } & Parameters<typeof useAuthMutation>[1]) {
  const signIn = useAuthMutation(
    (client) => client.signIn.email({ email: ada.email, password }),
    options,
  );
  return (
    <>
      <button onClick={() => signIn.mutate()} type="button">
        Sign in
      </button>
      {signIn.error && <p>failed: {isAuthError(signIn.error) ? signIn.error.code : "?"}</p>}
    </>
  );
}

const notifications = () => page.getByRole("region", { name: "Notifications" });

describe("useSession", () => {
  it("is null when signed out and the user when signed in", async () => {
    const { screen } = await renderWithAuth(<Who />, { fake: { users: [ada] } });
    await expect.element(screen.getByTestId("probe")).toHaveTextContent("signed out");

    const signedIn = await renderWithAuth(<Who />, {
      fake: { users: [ada], signedInAs: ada.email },
    });
    await expect
      .element(signedIn.screen.getByTestId("probe").last())
      .toHaveTextContent("signed in as Ada Lovelace");
  });
});

describe("useAuthMutation", () => {
  it("refetches the session after it succeeds and toasts its success message", async () => {
    const { screen } = await renderWithAuth(
      <>
        <Who />
        <SignInButton password={ada.password} successMessage="Welcome back" />
      </>,
      { fake: { users: [ada] } },
    );
    await expect.element(screen.getByTestId("probe")).toHaveTextContent("signed out");

    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect
      .element(screen.getByTestId("probe"))
      .toHaveTextContent("signed in as Ada Lovelace");
    await expect.element(notifications().getByText("Welcome back")).toBeVisible();
  });

  it("toasts the error code's message", async () => {
    const { screen } = await renderWithAuth(<SignInButton password="wrong" />, {
      fake: { users: [ada] },
    });
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect
      .element(notifications().getByText("That email and password don't match."))
      .toBeVisible();
    await expect.element(screen.getByText("failed: INVALID_EMAIL_OR_PASSWORD")).toBeVisible();
  });

  it("leaves the error to the caller with toastErrors: false", async () => {
    const { screen } = await renderWithAuth(<SignInButton password="wrong" toastErrors={false} />, {
      fake: { users: [ada] },
    });
    await screen.getByRole("button", { name: "Sign in" }).click();

    await expect.element(screen.getByText("failed: INVALID_EMAIL_OR_PASSWORD")).toBeVisible();
    expect(document.querySelector('[data-slot="toast"]')).toBeNull();
  });

  it("refetches only the queries it names", async () => {
    function Sessions() {
      const sessions = useSessions();
      return <output data-testid="probe">{sessions.data?.length ?? "…"} sessions</output>;
    }
    function RevokeOthers({ invalidate }: { invalidate: boolean }) {
      const revoke = useAuthMutation((client) => client.revokeOtherSessions(), {
        invalidates: invalidate ? undefined : [],
      });
      return (
        <button onClick={() => revoke.mutate()} type="button">
          Revoke {invalidate ? "and refresh" : "quietly"}
        </button>
      );
    }
    const { screen } = await renderWithAuth(
      <>
        <Sessions />
        <RevokeOthers invalidate={false} />
        <RevokeOthers invalidate />
      </>,
      { fake: { users: [{ ...ada, otherSessions: ["Firefox"] }], signedInAs: ada.email } },
    );
    await expect.element(screen.getByTestId("probe")).toHaveTextContent("2 sessions");

    await screen.getByRole("button", { name: "Revoke quietly" }).click();
    await new Promise((resolve) => setTimeout(resolve, 100));
    await expect.element(screen.getByTestId("probe")).toHaveTextContent("2 sessions");

    await screen.getByRole("button", { name: "Revoke and refresh" }).click();
    await expect.element(screen.getByTestId("probe")).toHaveTextContent("1 sessions");
  });
});
