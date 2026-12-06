import { afterEach, beforeAll, describe, expect, it, vi } from "vite-plus/test";
import { page } from "vite-plus/test/browser/context";
import { render } from "vitest-browser-react";

import { Toaster, toast } from "@/registry/ui-sdk/components/sumo/toaster";

describe("Toaster", () => {
  beforeAll(async () => {
    await import("@/registry/ui-sdk/styles/globals.css");
  });
  afterEach(() => {
    toast.dismiss();
  });

  it("shows a toast's title and description in the Notifications region", async () => {
    await render(<Toaster />);
    toast("Changes saved", { description: "Your profile is up to date." });

    const region = page.getByRole("region", { name: "Notifications" });
    await expect.element(region.getByText("Changes saved")).toBeVisible();
    await expect.element(region.getByText("Your profile is up to date.")).toBeVisible();
  });

  it("marks an error toast and shows only the error icon", async () => {
    await render(<Toaster />);
    toast.error("Couldn't save");

    const item = page.getByText("Couldn't save");
    await expect.element(item).toBeVisible();
    const toastElement = item.element().closest('[data-slot="toast"]')!;
    expect(toastElement.getAttribute("data-type")).toBe("error");
    const visibleIcons = [...toastElement.querySelectorAll("svg.lucide")].filter(
      (icon) => getComputedStyle(icon).display !== "none" && !icon.closest("button"),
    );
    expect(visibleIcons.map((icon) => icon.getAttribute("class"))).toEqual([
      expect.stringContaining("lucide-octagon-x"),
    ]);
  });

  it("runs the action and closes from the Close button", async () => {
    const onAction = vi.fn();
    await render(<Toaster />);
    toast("Session revoked", { action: { label: "Undo", onAction } });

    await page.getByRole("button", { name: "Undo" }).click();
    expect(onAction).toHaveBeenCalledOnce();

    toast("Email sent");
    const region = page.getByRole("region", { name: "Notifications" });
    await region.getByRole("button", { name: "Close" }).first().click();
    // Scoped to the region: the screen reader announcer keeps the text after it closes.
    await expect.element(region.getByText("Email sent")).not.toBeInTheDocument();
  });
});
