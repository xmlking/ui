import { describe, expect, it } from "vite-plus/test";

import { renderForm } from "../../form-harness";

/** Records, every frame for `ms`, whether the date popup is on the page. */
async function trackPopup(ms: number) {
  const seen: boolean[] = [];
  const end = performance.now() + ms;
  while (performance.now() < end) {
    seen.push(document.querySelector('[data-slot="popover-content"]') !== null);
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return seen;
}

/** How many times the popup went from shown to gone. */
const closings = (seen: boolean[]) =>
  seen.filter((shown, i) => i > 0 && seen[i - 1] && !shown).length;

describe("DateField popup", () => {
  it.each([
    ["single", [15]],
    ["range", [10, 18]],
  ] as const)("closes once after a pick, without reopening (%s)", async (mode, days) => {
    const { screen } = await renderForm({ when: undefined as unknown }, (form) => (
      <form.AppField name="when">
        {(field) => <field.DateField label="When" mode={mode} />}
      </form.AppField>
    ));

    await screen.getByLabelText("When").click();
    await expect.element(screen.getByRole("grid")).toBeVisible();
    const pick = (day: number) =>
      screen
        .getByRole("gridcell", { name: new RegExp(`\\b${day}\\b`) })
        .first()
        .click();
    for (const day of days.slice(0, -1)) await pick(day);
    // Watch from before the last pick, which closes the popup.
    const tracking = trackPopup(700);
    await pick(days.at(-1)!);
    const seen = await tracking;

    expect(closings(seen)).toBe(1);
    expect(seen.at(-1)).toBe(false);
  });
});

describe("DateField popup, with the theme's animations", () => {
  it("fades out without flashing back before it's removed", async () => {
    await import("@/registry/ui-sdk/styles/globals.css");
    const { screen } = await renderForm({ due: undefined as string | undefined }, (form) => (
      <form.AppField name="due">{(field) => <field.DateField label="Due" />}</form.AppField>
    ));

    await screen.getByLabelText("Due").click();
    await expect.element(screen.getByRole("grid")).toBeVisible();
    const opacities: number[] = [];
    const sampling = (async () => {
      const end = performance.now() + 700;
      while (performance.now() < end) {
        const popup = document.querySelector<HTMLElement>('[data-slot="popover-content"]');
        // Only the exit: data-ending-style is on while the popup animates out.
        if (popup?.hasAttribute("data-ending-style")) {
          opacities.push(Number(getComputedStyle(popup).opacity));
        }
        await new Promise((resolve) => requestAnimationFrame(resolve));
      }
    })();
    await screen
      .getByRole("gridcell", { name: /\b15\b/ })
      .first()
      .click();
    await sampling;

    expect(opacities.length).toBeGreaterThan(2);
    // Each frame of the exit is at most as visible as the one before it.
    expect(opacities).toEqual([...opacities].sort((a, b) => b - a));
    expect(opacities.at(-1)).toBeLessThan(0.05);
  });
});
