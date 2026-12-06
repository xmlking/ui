import { describe, expect, it } from "vite-plus/test";

import { renderForm } from "../../form-harness";

describe("FormWrapper", () => {
  it("posts if submitted before hydration, so values never reach the URL", async () => {
    // Before React hydrates a server-rendered page, a submit is the browser's own: a form
    // without a method would GET, putting every field, passwords included, in the URL.
    const { screen } = await renderForm({ password: "" }, (form) => (
      <form.AppField name="password">
        {(field) => <field.PasswordField label="Password" />}
      </form.AppField>
    ));
    const form = screen.getByRole("button", { name: "Submit" }).element().closest("form")!;
    expect(form.method).toBe("post");
  });
});
