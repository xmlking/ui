import { describe, expect, it } from "vite-plus/test";

import { deviceAuthorizationPlugin } from "@/registry/ui-sdk/components/auth/device-authorization/device-authorization";
import { createFakeAuthClient } from "@/registry/ui-sdk/testing/fake-auth-client";

import { renderWithAuth } from "../../../auth-harness";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };
const tv = { userCode: "ABCDEFGH", clientId: "living-room-tv", scope: "openid profile" };

describe("deviceAuthorizationPlugin", () => {
  it("approves a device from its code, typed in", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email, devices: [tv] });
    const { screen, search } = await renderWithAuth(null, {
      path: "/auth/device",
      fake,
      plugins: [deviceAuthorizationPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Continue" }).click();
    await expect.element(screen.getByText("Enter the code from your device.")).toBeVisible();
    await screen.getByLabelText("Code").fill("abcd efgh");
    await screen.getByRole("button", { name: "Continue" }).click();
    await expect.poll(search).toBe("?user_code=ABCD-EFGH");

    await expect
      .element(screen.getByRole("heading", { name: "Connect this device?" }))
      .toBeVisible();
    await expect.element(screen.getByText("App: living-room-tv")).toBeVisible();
    await expect.element(screen.getByText("Access: openid profile")).toBeVisible();
    await screen.getByRole("button", { name: "Approve" }).click();
    await expect.element(screen.getByRole("heading", { name: "Device connected" })).toBeVisible();
    expect(fake.deviceStatusOf("ABCD-EFGH")).toBe("approved");
  });

  it("denies a device from a link with its code", async () => {
    const fake = createFakeAuthClient({ users: [ada], signedInAs: ada.email, devices: [tv] });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/device?user_code=ABCD-EFGH",
      fake,
      plugins: [deviceAuthorizationPlugin(fake)],
    });
    await screen.getByRole("button", { name: "Deny" }).click();
    await expect.element(screen.getByRole("heading", { name: "Request denied" })).toBeVisible();
    expect(fake.deviceStatusOf("ABCD-EFGH")).toBe("denied");
  });

  it("explains a wrong or expired code, and takes another", async () => {
    const fake = createFakeAuthClient({
      users: [ada],
      signedInAs: ada.email,
      devices: [tv, { userCode: "OLDCODE1", expired: true }],
    });
    const { screen } = await renderWithAuth(null, {
      path: "/auth/device?user_code=WRONG-123",
      fake,
      plugins: [deviceAuthorizationPlugin(fake)],
    });
    await expect
      .element(screen.getByText("That code isn't right. Check it on your device and try again."))
      .toBeVisible();
    await screen.getByLabelText("Code").fill("OLDCODE1");
    await screen.getByRole("button", { name: "Continue" }).click();
    await expect
      .element(screen.getByText("That code has expired. Get a new one on your device."))
      .toBeVisible();
    await screen.getByLabelText("Code").fill("ABCD-EFGH");
    await screen.getByRole("button", { name: "Continue" }).click();
    await expect.element(screen.getByRole("button", { name: "Approve" })).toBeVisible();
  });

  it("sends signed-out visitors to sign in, then back to the code", async () => {
    const fake = createFakeAuthClient({ users: [ada], devices: [tv] });
    const { screen, pathname, search } = await renderWithAuth(null, {
      path: "/auth/device?user_code=ABCD-EFGH",
      fake,
      plugins: [deviceAuthorizationPlugin(fake)],
    });
    await expect.poll(pathname).toBe("/auth/sign-in");
    await screen.getByLabelText("Email").fill(ada.email);
    await screen.getByLabelText("Password").fill(ada.password);
    await screen.getByRole("button", { name: "Sign in", exact: true }).click();
    await expect.poll(pathname).toBe("/auth/device");
    expect(search()).toBe("?user_code=ABCD-EFGH");
    await expect.element(screen.getByRole("button", { name: "Approve" })).toBeVisible();
  });
});
