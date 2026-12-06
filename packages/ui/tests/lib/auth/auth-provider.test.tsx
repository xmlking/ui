import { toast } from "@ui-sdk/react/toast";
import { describe, expect, it } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";
import { render } from "vitest-browser-react";

import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";

import { renderWithAuth } from "../../auth-harness";

function Config() {
  const { basePath, settingsPath, redirectTo, emailAndPassword } = useAuth();
  return (
    <output data-testid="probe">
      {JSON.stringify({ basePath, settingsPath, redirectTo, emailAndPassword })}
    </output>
  );
}

function Text() {
  const { common, errors } = useLocalization();
  const passkey = useLocalization("passkey", { addPasskey: "Add passkey", passkeys: "Passkeys" });
  return (
    <output data-testid="probe">
      {common.email} | {common.password} | {errors.INVALID_EMAIL_OR_PASSWORD} | {passkey.addPasskey}{" "}
      | {passkey.passkeys}
    </output>
  );
}

describe("AuthProvider", () => {
  it("fills in better-auth's defaults and keeps the options it's given", async () => {
    const { screen } = await renderWithAuth(<Config />, {
      basePath: "/account",
      emailAndPassword: { rememberMe: true },
    });
    const config = JSON.parse(screen.getByTestId("probe").element().textContent!);
    expect(config).toEqual({
      basePath: "/account",
      settingsPath: "/settings",
      redirectTo: "/",
      emailAndPassword: {
        enabled: true,
        rememberMe: true,
        forgotPassword: true,
        requireEmailVerification: false,
        minPasswordLength: 8,
        maxPasswordLength: 128,
        strengthMeter: false,
      },
    });
  });

  it("overrides single strings, its own and a plugin's, and keeps the rest", async () => {
    const { screen } = await renderWithAuth(<Text />, {
      localization: {
        common: { email: "E-mail" },
        errors: { INVALID_EMAIL_OR_PASSWORD: "Wrong email or password" },
        passkey: { addPasskey: "New passkey" },
      },
    });
    await expect
      .element(screen.getByTestId("probe"))
      .toHaveTextContent("E-mail | Password | Wrong email or password | New passkey | Passkeys");
  });

  it("renders a Toaster unless told not to", async () => {
    await renderWithAuth(null);
    toast("Signed out");
    await expect
      .element(page.getByRole("region", { name: "Notifications" }).getByText("Signed out"))
      .toBeVisible();
  });

  it("renders no Toaster with toaster={false}", async () => {
    await renderWithAuth(null, { toaster: false });
    toast("Signed out");
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(document.querySelector('[data-slot="toast"]')).toBeNull();
  });

  it("explains a missing provider", async () => {
    function Orphan() {
      try {
        useAuth();
        return <output data-testid="probe">no error</output>;
      } catch (error) {
        return <output data-testid="probe">{(error as Error).message}</output>;
      }
    }
    const screen = await render(<Orphan />);
    await expect
      .element(screen.getByTestId("probe"))
      .toHaveTextContent("useAuth() needs an <AuthProvider> above it.");
  });
});
