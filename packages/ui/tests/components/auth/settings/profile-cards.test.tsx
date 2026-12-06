import { beforeAll, describe, expect, it } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser/context";

import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import type { AuthField } from "@/registry/ui-sdk/lib/auth/fields";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const toasts = () => page.getByRole("region", { name: "Notifications" });

async function photo(type = "image/png") {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 420;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#7c3aed";
  context.fillRect(0, 0, 640, 420);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), type));
  return new File([blob], "photo.png", { type });
}

// The specs load no Tailwind; give the cropper the fixed size its classes give it in an app.
beforeAll(() => {
  const style = document.createElement("style");
  style.textContent =
    '[data-slot="image-cropper-viewport"] { position: relative; width: 256px; height: 256px; overflow: hidden; }';
  document.head.append(style);
});

const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;

describe("ChangeAvatarCard", () => {
  it("crops a chosen picture and saves it as a small data URL without an upload", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const { screen } = await renderWithAuth(null, { path: "/settings/account", fake });
    await expect.element(screen.getByRole("heading", { name: "Avatar" })).toBeVisible();

    await userEvent.upload(fileInput(), [await photo()]);
    const cropper = screen.getByRole("group", { name: "Crop your picture" });
    await expect.element(cropper).toBeVisible();
    await expect.element(cropper.getByRole("button", { name: "Save" })).toBeEnabled();
    await cropper.getByRole("button", { name: "Save" }).click();

    await expect.element(toasts().getByText("Avatar saved.")).toBeVisible();
    const image = (await fake.getSession()).data?.user.image;
    expect(image).toMatch(/^data:image\/(webp|png);base64,/);
    await expect.element(screen.getByRole("button", { name: "Remove" })).toBeVisible();
  });

  it("hands the cropped file to the app's upload and saves its URL", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    const uploads: File[] = [];
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      avatar: {
        size: 128,
        upload: async (file) => {
          uploads.push(file);
          return "https://cdn.example/ada.webp";
        },
      },
    });
    await expect.element(screen.getByRole("heading", { name: "Avatar" })).toBeVisible();
    await userEvent.upload(fileInput(), [await photo()]);
    const save = screen
      .getByRole("group", { name: "Crop your picture" })
      .getByRole("button", { name: "Save" });
    await expect.element(save).toBeEnabled();
    await save.click();

    await expect
      .poll(async () => (await fake.getSession()).data?.user.image)
      .toBe("https://cdn.example/ada.webp");
    const bitmap = await createImageBitmap(uploads[0]!);
    expect([bitmap.width, bitmap.height]).toEqual([128, 128]);
  });

  it("removes the picture", async () => {
    const fake = createFakeAuthClient({
      users: [{ ...ada, image: "https://cdn.example/ada.webp" }],
      signedInAs: ada.email,
    });
    const { screen } = await renderWithAuth(null, { path: "/settings/account", fake });
    await screen.getByRole("button", { name: "Remove" }).click();
    await expect.element(toasts().getByText("Avatar removed.")).toBeVisible();
    expect((await fake.getSession()).data?.user.image).toBeNull();
  });

  it("is hidden with avatar={false}", async () => {
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake: { users: [ada], signedInAs: ada.email },
      avatar: false,
    });
    await expect.element(screen.getByRole("heading", { name: "Name" })).toBeVisible();
    expect(screen.getByRole("heading", { name: "Avatar" }).query()).toBeNull();
  });
});

const fields: AuthField[] = [
  { name: "company", label: "Company" },
  { name: "age", label: "Age", type: "number", min: 13 },
  {
    name: "plan",
    label: "Plan",
    type: "select",
    options: [
      { label: "Free", value: "free" },
      { label: "Pro", value: "pro" },
    ],
  },
  { name: "newsletter", label: "Send me the newsletter", type: "boolean", signUp: false },
];

describe("ProfileCard", () => {
  it("edits the additional fields, each with its own control, and saves them", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email });
    await fake.updateUser({ company: "Analytical", age: 36 } as { name?: string });
    const { screen } = await renderWithAuth(null, {
      path: "/settings/account",
      fake,
      additionalFields: fields,
    });
    const card = screen.getByRole("heading", { name: "Profile" });
    await expect.element(card).toBeVisible();
    await expect.element(screen.getByLabelText("Company")).toHaveValue("Analytical");
    await expect.element(screen.getByLabelText("Age")).toHaveValue(36);

    await screen.getByLabelText("Age").fill("9");
    await screen.getByRole("button", { name: "Save" }).nth(1).click();
    await expect.element(screen.getByText("Use 13 or more.")).toBeVisible();

    await screen.getByLabelText("Age").fill("37");
    await screen.getByLabelText("Send me the newsletter").click();
    await screen.getByRole("combobox", { name: "Plan" }).click();
    await page.getByRole("option", { name: "Pro" }).click();
    await screen.getByRole("button", { name: "Save" }).nth(1).click();

    await expect.element(toasts().getByText("Profile saved.")).toBeVisible();
    const user = (await fake.getSession()).data?.user as Record<string, unknown>;
    expect(user).toMatchObject({ company: "Analytical", age: 37, plan: "pro", newsletter: true });
  });
});

describe("Theme", () => {
  function fakeTheme() {
    const state = { theme: "system" as string | undefined, set: [] as string[] };
    return {
      state,
      options: {
        get theme() {
          return state.theme;
        },
        setTheme: (theme: string) => {
          state.set.push(theme);
          state.theme = theme;
        },
      },
    };
  }

  it("picks the theme on the Appearance card and from the user menu", async () => {
    const { state, options } = fakeTheme();
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/settings/account",
      fake: { users: [ada], signedInAs: ada.email },
      theme: options,
    });
    const appearance = screen.getByRole("radiogroup", { name: "Appearance" });
    await expect.element(appearance.getByRole("radio", { name: "System" })).toBeChecked();
    await appearance.getByRole("radio", { name: "Dark" }).click();
    expect(state.set).toEqual(["dark"]);

    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await page.getByRole("menuitem", { name: "Theme" }).click();
    await page.getByRole("menuitemradio", { name: "Light" }).click();
    expect(state.set).toEqual(["dark", "light"]);
  });

  it("isn't offered without a theme", async () => {
    const { screen } = await renderWithAuth(<UserButton />, {
      path: "/settings/account",
      fake: { users: [ada], signedInAs: ada.email },
    });
    await screen.getByRole("button", { name: /Ada Lovelace/ }).click();
    await expect.element(page.getByRole("menuitem", { name: "Settings" })).toBeVisible();
    expect(page.getByRole("menuitem", { name: "Theme" }).query()).toBeNull();
    expect(screen.getByRole("heading", { name: "Appearance" }).query()).toBeNull();
  });
});
