import { describe, expect, it } from "vite-plus/test";

import { initials } from "@/registry/ui-sdk/components/auth/user-avatar";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { safeRedirect } from "@/registry/ui-sdk/lib/auth/paths";

describe("safeRedirect", () => {
  it("keeps paths on this site", () => {
    expect(safeRedirect("/billing?tab=invoices#latest", "/")).toBe("/billing?tab=invoices#latest");
  });

  it("drops anything that could leave the site", () => {
    for (const value of [
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "billing",
      "",
      null,
      undefined,
    ]) {
      expect(safeRedirect(value, "/home")).toBe("/home");
    }
  });
});

describe("format", () => {
  it("fills placeholders and leaves unknown ones", () => {
    expect(format("Resend in {seconds}s to {email}", { seconds: 30 })).toBe(
      "Resend in 30s to {email}",
    );
  });
});

describe("initials", () => {
  it("takes the first two words of the name, else the email", () => {
    expect(initials({ name: "Ada King Lovelace", email: "ada@example.com" })).toBe("AK");
    expect(initials({ name: "ada", email: "ada@example.com" })).toBe("A");
    expect(initials({ name: " ", email: "ada@example.com" })).toBe("AD");
  });
});
