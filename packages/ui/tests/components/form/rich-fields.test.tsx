import { userEvent } from "vite-plus/test/browser/context";
import { describe, expect, it } from "vite-plus/test";
import { z } from "zod";

import { renderForm } from "../../form-harness";

// ui-sdk keeps these native inputs visually hidden, so specs reach them directly.
const fileInput = (root: HTMLElement) =>
  root.querySelector<HTMLInputElement>('input[type="file"]')!;
const focusSlider = (root: HTMLElement, thumb: number) =>
  root.querySelectorAll<HTMLInputElement>('input[type="range"]')[thumb]!.focus();

describe("SliderField", () => {
  it("steps with the keyboard and shows the value", async () => {
    const { screen, submit, submitted } = await renderForm({ volume: 40 }, (form) => (
      <form.AppField name="volume">
        {(field) => <field.SliderField label="Volume" step={5} />}
      </form.AppField>
    ));

    focusSlider(screen.container, 0);
    await userEvent.keyboard("{Home}{ArrowRight}{ArrowRight}");
    await expect.element(screen.getByText("10", { exact: true })).toBeVisible();
    await submit();

    expect(submitted()).toEqual({ volume: 10 });
  });

  it("moves each thumb of a range on its own", async () => {
    const { screen, submit, submitted } = await renderForm({ price: [20, 80] }, (form) => (
      <form.AppField name="price">{(field) => <field.SliderField label="Price" />}</form.AppField>
    ));

    const thumbs = screen.container.querySelectorAll<HTMLElement>('[data-slot="slider-thumb"]');
    expect(
      [...thumbs].map((thumb) => thumb.style.getPropertyValue("--slider-thumb-position")),
    ).toEqual(["20%", "80%"]);
    await expect.element(screen.getByRole("slider", { name: "Price maximum" })).toHaveValue("80");
    focusSlider(screen.container, 1);
    await userEvent.keyboard("{ArrowLeft}");
    await submit();

    expect(submitted()).toEqual({ price: [20, 79] });
  });

  it("submits a [start, end] range", async () => {
    const { screen, submit, submitted } = await renderForm({ price: [20, 80] }, (form) => (
      <form.AppField name="price">{(field) => <field.SliderField label="Price" />}</form.AppField>
    ));

    await expect.element(screen.getByText("20 – 80")).toBeVisible();
    focusSlider(screen.container, 0);
    await userEvent.keyboard("{ArrowRight}");
    await submit();

    expect(submitted()).toEqual({ price: [21, 80] });
  });
});

describe("RatingField", () => {
  it("submits the picked score", async () => {
    const { screen, submit, submitted } = await renderForm(
      { rating: undefined as number | undefined },
      (form) => (
        <form.AppField name="rating">
          {(field) => <field.RatingField label="Rating" />}
        </form.AppField>
      ),
    );

    await screen.getByRole("radio", { name: "4 stars" }).click({ force: true });
    await submit();

    expect(submitted()).toEqual({ rating: 4 });
  });
});

describe("DateField", () => {
  it("submits the picked day as an ISO date and shows it on the trigger", async () => {
    const { screen, submit, submitted } = await renderForm(
      { due: undefined as string | undefined },
      (form) => (
        <form.AppField name="due">{(field) => <field.DateField label="Due date" />}</form.AppField>
      ),
    );
    const trigger = screen.getByLabelText("Due date");

    await expect.element(trigger).toHaveTextContent("Pick a date");
    await trigger.click();
    const day = screen.getByRole("gridcell").filter({ hasText: /^15$/ }).first();
    await day.getByRole("button").or(day).first().click();
    await submit();

    const value = submitted()?.due;
    expect(value).toMatch(/^\d{4}-\d{2}-15$/);
    expect(z.iso.date().safeParse(value).success).toBe(true);
    await expect.element(trigger).not.toHaveTextContent("Pick a date");
  });
});

describe("FileUploadField", () => {
  const pdf = new File(["%PDF-1.7"], "report.pdf", { type: "application/pdf" });
  const png = new File(["png"], "photo.png", { type: "image/png" });

  it("lists picked files and submits them as a File[]", async () => {
    const { screen, submit, submitted } = await renderForm({ files: [] as File[] }, (form) => (
      <form.AppField name="files">
        {(field) => <field.FileUploadField accept=".pdf" label="Attachments" multiple />}
      </form.AppField>
    ));

    await userEvent.upload(fileInput(screen.container), [pdf]);
    await expect.element(screen.getByText("report.pdf")).toBeVisible();
    await submit();

    expect(submitted()?.files.map((file) => file.name)).toEqual(["report.pdf"]);
  });

  it("explains why a file was rejected", async () => {
    const { screen, submit, submitted } = await renderForm({ files: [] as File[] }, (form) => (
      <form.AppField name="files">
        {(field) => <field.FileUploadField accept=".pdf" label="Attachments" />}
      </form.AppField>
    ));

    await userEvent.upload(fileInput(screen.container), [png]);

    await expect
      .element(screen.getByRole("alert"))
      .toHaveTextContent("photo.png isn't an accepted type.");
    await submit();
    expect(submitted()).toEqual({ files: [] });
  });
});

describe("form components", () => {
  it("FormErrors summarizes every field's errors after a failed submit", async () => {
    const schema = z.object({
      name: z.string().min(1, "Name is required"),
      age: z.number("Age is required"),
    });
    const { screen, submit } = await renderForm(
      { name: "", age: undefined as number | undefined },
      (form) => (
        <>
          <form.AppField name="name">{(field) => <field.TextField label="Name" />}</form.AppField>
          <form.AppField name="age">{(field) => <field.NumberField label="Age" />}</form.AppField>
        </>
      ),
      { schema },
    );

    await submit();

    const summary = screen.getByRole("alert").filter({ hasText: "Please fix the following" });
    await expect.element(summary).toMatchTextContent("name: Name is required");
    await expect.element(summary).toMatchTextContent("age: Age is required");
  });

  it("HiddenField submits its value without rendering a control", async () => {
    const { screen, submit, submitted } = await renderForm({ id: "p-42", name: "" }, (form) => (
      <>
        <form.AppField name="id">{(field) => <field.HiddenField />}</form.AppField>
        <form.AppField name="name">{(field) => <field.TextField label="Name" />}</form.AppField>
      </>
    ));

    await screen.getByLabelText("Name").fill("Ada");
    await submit();

    expect(submitted()).toEqual({ id: "p-42", name: "Ada" });
    expect(screen.container.querySelector('input[type="hidden"][name="id"]')).not.toBeNull();
  });
});
