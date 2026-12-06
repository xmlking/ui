import { describe, expect, it, onTestFinished, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { rememberEmailToVerify } from "@/registry/ui-sdk/components/auth/verify-email";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

describe("VerifyEmail", () => {
  it("resends the link once the cooldown is over", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const fake = createFakeAuthClient({ users: [{ ...ada, emailVerified: false }] });
    rememberEmailToVerify(ada.email);
    const { screen } = await renderWithAuth(null, { path: "/auth/verify-email", fake });

    await expect.element(screen.getByRole("button", { name: "Resend in 60s" })).toBeDisabled();
    vi.advanceTimersByTime(60_000);

    await screen.getByRole("button", { name: "Resend email" }).click();
    await expect
      .element(
        page.getByRole("region", { name: "Notifications" }).getByText("Verification email sent."),
      )
      .toBeVisible();
    expect(fake.outbox.filter((mail) => mail.kind === "verification")).toHaveLength(1);
    await expect.element(screen.getByRole("button", { name: "Resend in 60s" })).toBeDisabled();
  });

  it("still explains itself without an address to resend to", async () => {
    const { screen } = await renderWithAuth(null, { path: "/auth/verify-email" });
    await expect
      .element(screen.getByText("We sent you a link. Open it to verify your email."))
      .toBeVisible();
    expect(screen.getByRole("button").query()).toBeNull();
  });
});
