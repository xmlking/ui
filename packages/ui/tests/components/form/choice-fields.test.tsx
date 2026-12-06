import { userEvent } from "vite-plus/test/browser/context";
import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { renderForm } from "../../form-harness";

const plans = [
  { label: "Starter", value: "starter", description: "For side projects" },
  { label: "Pro", value: "pro" },
  { label: "Enterprise", value: "enterprise", disabled: true },
];

describe("CheckboxField", () => {
  it("submits true once checked by clicking its label", async () => {
    const { screen, submit, submitted } = await renderForm({ terms: false }, (form) => (
      <form.AppField name="terms">
        {(field) => <field.CheckboxField label="I accept the terms" />}
      </form.AppField>
    ));

    await screen.getByText("I accept the terms").click();
    await submit();

    expect(submitted()).toEqual({ terms: true });
  });

  it("shows the schema's message when left unchecked", async () => {
    const schema = z.object({ terms: z.literal(true, "You must accept the terms") });
    const { screen, submit } = await renderForm(
      { terms: false },
      (form) => (
        <form.AppField name="terms">
          {(field) => <field.CheckboxField label="I accept the terms" />}
        </form.AppField>
      ),
      { schema },
    );

    await submit();

    await expect
      .element(screen.getByRole("alert").first())
      .toHaveTextContent("You must accept the terms");
  });
});

describe("SwitchField", () => {
  it("submits the toggled state", async () => {
    const { screen, submit, submitted } = await renderForm({ mfa: false }, (form) => (
      <form.AppField name="mfa">
        {(field) => <field.SwitchField label="Two-factor authentication" />}
      </form.AppField>
    ));

    await screen.getByRole("switch", { name: "Two-factor authentication" }).click();
    await submit();

    expect(submitted()).toEqual({ mfa: true });
  });
});

describe("CheckboxGroupField", () => {
  it("submits the checked values in a string[]", async () => {
    const { screen, submit, submitted } = await renderForm({ addons: ["pro"] }, (form) => (
      <form.AppField name="addons">
        {(field) => <field.CheckboxGroupField label="Add-ons" options={plans} />}
      </form.AppField>
    ));

    await screen.getByRole("checkbox", { name: "Starter" }).click();
    await screen.getByRole("checkbox", { name: "Pro" }).click();
    await submit();

    expect(submitted()).toEqual({ addons: ["starter"] });
    await expect.element(screen.getByRole("checkbox", { name: "Enterprise" })).toBeDisabled();
  });
});

describe("RadioGroupField", () => {
  it.each(["list", "card"] as const)("submits the checked option (%s)", async (variant) => {
    const { screen, submit, submitted } = await renderForm({ plan: "" }, (form) => (
      <form.AppField name="plan">
        {(field) => <field.RadioGroupField label="Plan" options={plans} variant={variant} />}
      </form.AppField>
    ));

    await screen.getByRole("radio", { name: "Pro" }).click();
    await submit();

    expect(submitted()).toEqual({ plan: "pro" });
  });
});

describe("SelectField", () => {
  it("shows the chosen label on the trigger and submits its value", async () => {
    const { screen, submit, submitted } = await renderForm(
      { plan: undefined as string | undefined },
      (form) => (
        <form.AppField name="plan">
          {(field) => <field.SelectField label="Plan" options={plans} placeholder="Choose" />}
        </form.AppField>
      ),
    );
    const trigger = screen.getByLabelText("Plan");

    await expect.element(trigger).toHaveTextContent("Choose");
    await trigger.click();
    await screen.getByRole("option", { name: "Pro" }).click();
    await expect.element(trigger).toHaveTextContent("Pro");
    await submit();

    expect(submitted()).toEqual({ plan: "pro" });
  });
});

describe("ComboboxField", () => {
  it("filters options as the user types and submits the chosen value", async () => {
    const { screen, submit, submitted } = await renderForm(
      { plan: undefined as string | undefined },
      (form) => (
        <form.AppField name="plan">
          {(field) => <field.ComboboxField label="Plan" options={plans} />}
        </form.AppField>
      ),
    );

    await screen.getByLabelText("Plan").fill("sta");
    await expect.element(screen.getByRole("option", { name: "Pro" })).not.toBeInTheDocument();
    await screen.getByRole("option", { name: "Starter" }).click();
    await submit();

    expect(submitted()).toEqual({ plan: "starter" });
  });
});

describe("MultiSelectField", () => {
  it("adds chosen options as chips and removes them", async () => {
    const { screen, submit, submitted } = await renderForm({ plans: ["pro"] }, (form) => (
      <form.AppField name="plans">
        {(field) => <field.MultiSelectField label="Plans" options={plans} />}
      </form.AppField>
    ));

    await screen.getByLabelText("Plans").click();
    await screen.getByRole("option", { name: "Starter" }).click();
    await userEvent.keyboard("{Escape}");
    await screen
      .getByRole("button", { name: /Remove/ })
      .first()
      .click();
    await submit();

    expect(submitted()).toEqual({ plans: ["starter"] });
  });
});

describe("TagField", () => {
  it("adds typed text as a tag on Enter", async () => {
    const { screen, submit, submitted } = await renderForm({ tags: ["react"] }, (form) => (
      <form.AppField name="tags">
        {(field) => <field.TagField label="Tags" suggestions={["react", "vue"]} />}
      </form.AppField>
    ));

    await screen.getByLabelText("Tags").fill("svelte ");
    await expect.element(screen.getByRole("option", { name: /Add “svelte”/ })).toBeVisible();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard("{Escape}");
    await submit();

    expect(submitted()).toEqual({ tags: ["react", "svelte"] });
  });
});

describe("ToggleGroupField", () => {
  it("submits one string without `multiple`", async () => {
    const { screen, submit, submitted } = await renderForm({ align: "left" }, (form) => (
      <form.AppField name="align">
        {(field) => (
          <field.ToggleGroupField
            label="Align"
            options={[
              { label: "Left", value: "left" },
              { label: "Center", value: "center" },
            ]}
          />
        )}
      </form.AppField>
    ));

    await screen.getByRole("button", { name: "Center" }).click();
    await submit();

    expect(submitted()).toEqual({ align: "center" });
  });

  it("submits a string[] with `multiple`", async () => {
    const { screen, submit, submitted } = await renderForm({ style: [] as string[] }, (form) => (
      <form.AppField name="style">
        {(field) => (
          <field.ToggleGroupField
            label="Style"
            multiple
            options={[
              { label: "Bold", value: "bold" },
              { label: "Italic", value: "italic" },
            ]}
          />
        )}
      </form.AppField>
    ));

    await screen.getByRole("button", { name: "Bold" }).click();
    await screen.getByRole("button", { name: "Italic" }).click();
    await submit();

    expect(submitted()).toEqual({ style: ["bold", "italic"] });
  });
});

describe("SegmentedControlField", () => {
  it("submits the checked segment", async () => {
    const { screen, submit, submitted } = await renderForm({ view: "list" }, (form) => (
      <form.AppField name="view">
        {(field) => (
          <field.SegmentedControlField
            label="View"
            options={[
              { label: "List", value: "list" },
              { label: "Grid", value: "grid" },
            ]}
          />
        )}
      </form.AppField>
    ));

    await screen.getByRole("radio", { name: "Grid" }).click();
    await submit();

    expect(submitted()).toEqual({ view: "grid" });
  });
});
