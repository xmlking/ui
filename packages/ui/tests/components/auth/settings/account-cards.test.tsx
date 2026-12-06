import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

describe("UpdateNameCard", () => {
  it("saves the name and shows it everywhere the session is used", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(<UserButton />, { path: "/settings/account", fake });
    const name = screen.getByLabelText("Name");
    await expect.element(name).toHaveValue("Ada Lovelace");

    await name.fill("Ada King");
    await screen.getByRole("button", { name: "Save" }).click();

    await expect.element(toasts().getByText("Name saved.")).toBeVisible();
    expect((await fake.getSession()).data?.user.name).toBe("Ada King");
    await expect.element(name).toHaveValue("Ada King");
    await expect.element(screen.getByRole("button", { name: /Ada King/ })).toBeVisible();
  });

  it("needs a name", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake: { users: [ada], signedInAs: ada.email },
    });
    await screen.getByLabelText("Name").fill("  ");
    await screen.getByRole("button", { name: "Save" }).click();
    await expect.element(screen.getByText("Enter your name.")).toBeVisible();
  });
});

describe("ChangeEmailCard", () => {
  it("emails a confirmation to the new address", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, { path: "/settings/account", fake });
    await screen.getByLabelText("New email").fill("ada@analytical.example");
    await screen.getByRole("button", { name: "Change email" }).click();

    await expect
      .element(toasts().getByText("Check ada@analytical.example to confirm the change."))
      .toBeVisible();
    expect(fake.lastToken("ada@analytical.example", "change-email")).toBeDefined();
    await expect.element(screen.getByLabelText("New email")).toHaveValue("");
  });

  it("refuses the current email and one that's taken", async () => {
    const grace = { name: "Grace Hopper", email: "grace@example.com", password: "compiler-1952" };
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake: { users: [ada, grace], signedInAs: ada.email },
    });
    const email = screen.getByLabelText("New email");
    await email.fill(ada.email);
    await screen.getByRole("button", { name: "Change email" }).click();
    await expect.element(screen.getByText("That's already your email.")).toBeVisible();

    await email.fill(grace.email);
    await screen.getByRole("button", { name: "Change email" }).click();
    await expect
      .element(screen.getByText("An account with that email already exists."))
      .toBeVisible();
  });
});
