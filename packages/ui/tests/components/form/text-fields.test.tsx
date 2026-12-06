import { userEvent } from "vite-plus/test/browser/context";
import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { renderForm } from "../../form-harness";

describe("TextField", () => {
  it("submits what the user types, found by its label", async () => {
    const { screen, submit, submitted } = await renderForm({ email: "" }, (form) => (
      <form.AppField name="email">
        {(field) => <field.TextField label="Email" type="email" />}
      </form.AppField>
    ));

    await screen.getByLabelText("Email").fill("ada@example.com");
    await submit();

    expect(submitted()).toEqual({ email: "ada@example.com" });
  });

  it("shows the schema's message and marks the input invalid after a failed submit", async () => {
    const schema = z.object({ email: z.email("Enter a valid email") });
    const { screen, submit, onSubmit } = await renderForm(
      { email: "nope" },
      (form) => (
        <form.AppField name="email">
          {(field) => <field.TextField description="We never share it." label="Email" />}
        </form.AppField>
      ),
      { schema },
    );

    await submit();

    const input = screen.getByLabelText("Email");
    await expect.element(input).toHaveAttribute("aria-invalid", "true");
    await expect
      .element(screen.getByRole("alert").first())
      .toHaveTextContent("Enter a valid email");
    await expect.element(screen.getByText("We never share it.")).toBeVisible();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("shows a string tooltip on its help button", async () => {
    const { screen } = await renderForm({ name: "" }, (form) => (
      <form.AppField name="name">
        {(field) => <field.TextField label="Name" tooltip="As on your passport" />}
      </form.AppField>
    ));

    await screen.getByRole("button", { name: "More information" }).hover();

    await expect.element(screen.getByText("As on your passport")).toBeVisible();
  });
});

describe("TextareaField", () => {
  it("submits the text and counts characters against maxLength", async () => {
    const { screen, submit, submitted } = await renderForm({ bio: "" }, (form) => (
      <form.AppField name="bio">
        {(field) => <field.TextareaField label="Bio" maxLength={20} showCount />}
      </form.AppField>
    ));

    await screen.getByLabelText("Bio").fill("Hello");
    await expect.element(screen.getByText("5 / 20")).toBeVisible();
    await submit();

    expect(submitted()).toEqual({ bio: "Hello" });
  });
});

describe("PasswordField", () => {
  it("reveals and hides the password", async () => {
    const { screen } = await renderForm({ password: "s3cret" }, (form) => (
      <form.AppField name="password">
        {(field) => <field.PasswordField label="Password" />}
      </form.AppField>
    ));
    const input = screen.getByLabelText("Password", { exact: true });

    await expect.element(input).toHaveAttribute("type", "password");
    await screen.getByRole("button", { name: "Show password" }).click();
    await expect.element(input).toHaveAttribute("type", "text");
    await screen.getByRole("button", { name: "Hide password" }).click();
    await expect.element(input).toHaveAttribute("type", "password");
  });
});

describe("NumberField", () => {
  it("submits a number, and undefined once cleared", async () => {
    const { screen, submit, submitted } = await renderForm(
      { age: 30 as number | undefined },
      (form) => (
        <form.AppField name="age">{(field) => <field.NumberField label="Age" />}</form.AppField>
      ),
    );
    const input = screen.getByLabelText("Age");

    await input.fill("42");
    await submit();
    expect(submitted()).toEqual({ age: 42 });

    await input.clear();
    await submit();
    expect(submitted()).toEqual({ age: undefined });
  });
});

describe("OTPField", () => {
  it("submits the typed code", async () => {
    const { screen, submit, submitted } = await renderForm({ otp: "" }, (form) => (
      <form.AppField name="otp">{(field) => <field.OTPField label="Code" />}</form.AppField>
    ));

    await screen.getByLabelText("Code").click();
    await userEvent.keyboard("123456");
    await submit();

    expect(submitted()).toEqual({ otp: "123456" });
  });
});

describe("field errors", () => {
  it("shows a validator's plain string error", async () => {
    const { screen, submit } = await renderForm({ slug: "acme" }, (form) => (
      <form.AppField
        name="slug"
        validators={{
          onSubmit: ({ value }) => (value === "acme" ? "That slug is taken" : undefined),
        }}
      >
        {(field) => <field.TextField label="Slug" />}
      </form.AppField>
    ));

    await submit();

    await expect.element(screen.getByRole("alert").first()).toHaveTextContent("That slug is taken");
  });

  it("shows a field error set by a form-level async validator", async () => {
    const { screen, submit, onSubmit } = await renderForm(
      { slug: "acme" },
      (form) => (
        <form.AppField name="slug">{(field) => <field.TextField label="Slug" />}</form.AppField>
      ),
      {
        onSubmitAsync: async ({ value }) =>
          value.slug === "acme" ? { fields: { slug: "That slug is taken" } } : undefined,
      },
    );

    await submit();

    await expect.element(screen.getByRole("alert").first()).toHaveTextContent("That slug is taken");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
