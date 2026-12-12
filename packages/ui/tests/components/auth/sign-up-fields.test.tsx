import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";

import { scorePassword } from "@/registry/ui-sdk/components/auth/password-strength";
import type { AuthField } from "@/registry/ui-sdk/lib/auth/fields";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../auth-harness";

const fields: AuthField[] = [
  { name: "company", label: "Company", required: true },
  { name: "seats", label: "Seats", type: "number", min: 1, max: 50 },
  {
    name: "plan",
    label: "Plan",
    type: "select",
    options: [
      { label: "Free", value: "free" },
      { label: "Pro", value: "pro" },
    ],
  },
  { name: "terms", label: "I accept the terms", type: "boolean", required: true },
  { name: "birthday", label: "Birthday", type: "date" },
  { name: "nickname", label: "Nickname", signUp: false },
];

describe("SignUp with additionalFields", () => {
  it("renders each type, checks them, and sends typed values", async () => {
    const fake = createFakeAuthClient();
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake,
      additionalFields: fields,
    });
    await screen.getByLabelText("Name").fill("Ada Lovelace");
    await screen.getByLabelText("Email").fill("ada@example.com");
    await screen.getByLabelText("Password").fill("analytical-engine");
    expect(screen.getByLabelText("Nickname").query()).toBeNull();

    await screen.getByLabelText("Seats").fill("99");
    await screen.getByRole("button", { name: "Create account" }).click();
    await expect.element(screen.getByText("Company is required.")).toBeVisible();
    await expect.element(screen.getByText("Use 50 or less.")).toBeVisible();
    await expect.element(screen.getByText("I accept the terms is required.")).toBeVisible();

    await screen.getByLabelText("Company").fill("  Analytical  ");
    await screen.getByLabelText("Seats").fill("3");
    await screen.getByRole("combobox", { name: "Plan" }).click();
    await page.getByRole("option", { name: "Pro" }).click();
    await screen.getByLabelText("I accept the terms").click();
    await screen.getByLabelText("Birthday").click();
    await page.getByRole("combobox", { name: "Year" }).selectOptions("1990");
    await page.getByRole("combobox", { name: "Month" }).selectOptions("6");
    await page.getByRole("gridcell", { name: /\bJune 15\b|\b15 June\b/ }).click();
    await expect.element(screen.getByLabelText("Birthday")).toMatchTextContent(/1990/);
    await screen.getByRole("button", { name: "Create account" }).click();

    await expect.poll(pathname).toBe("/");
    const user = (await fake.getSession()).data?.user as Record<string, unknown>;
    expect(user).toMatchObject({
      company: "Analytical",
      seats: 3,
      plan: "pro",
      terms: true,
      birthday: new Date("1990-06-15T00:00:00.000Z"),
    });
  });
});

describe("PasswordStrengthMeter", () => {
  it("scores length most, then the kinds of characters", () => {
    expect(scorePassword("")).toBe(0);
    expect(scorePassword("short1!")).toBe(1);
    expect(scorePassword("password123")).toBe(1);
    expect(scorePassword("aaaaaaaaaaaa")).toBe(1);
    expect(scorePassword("lowercaseonly")).toBe(2);
    expect(scorePassword("Analytical1")).toBe(2);
    expect(scorePassword("Analytical-1843")).toBe(4);
    expect(scorePassword("correct horse battery staple")).toBe(3);
  });

  it("shows under new passwords when turned on, and never blocks a weak one", async () => {
    const fake = createFakeAuthClient();
    const { screen, pathname } = await renderWithAuth(null, {
      path: "/auth/sign-up",
      fake,
      emailAndPassword: { strengthMeter: true },
    });
    expect(screen.getByRole("meter").query()).toBeNull();
    await screen.getByLabelText("Password").fill("lowercaseonly");
    const meter = screen.getByRole("meter", { name: "Password strength" });
    await expect.element(meter).toHaveAttribute("aria-valuenow", "2");
    await expect.element(meter.getByText("Fair")).toBeVisible();

    await screen.getByLabelText("Password").fill("Analytical-1843");
    await expect.element(meter.getByText("Strong")).toBeVisible();

    await screen.getByLabelText("Password").fill("aaaaaaaa");
    await expect.element(meter.getByText("Weak")).toBeVisible();
    await screen.getByLabelText("Name").fill("Ada");
    await screen.getByLabelText("Email").fill("ada@example.com");
    await screen.getByRole("button", { name: "Create account" }).click();
    await expect.poll(pathname).toBe("/");
  });

  it("is off by default", async () => {
    const { screen } = await renderWithAuth(null, { path: "/auth/sign-up" });
    await screen.getByLabelText("Password").fill("Analytical-1843");
    expect(screen.getByRole("meter").query()).toBeNull();
  });
});
