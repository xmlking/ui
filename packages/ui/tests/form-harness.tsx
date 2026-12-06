import type * as React from "react";
import { render } from "vitest-browser-react";
import { vi } from "vite-plus/test";
import type { z } from "zod";

import { useAppForm } from "@/registry/ui-sdk/components/form/use-app-form";

type AppForm = ReturnType<typeof useAppForm>;

/**
 * Renders a real `useAppForm` with a submit button, so specs drive fields the way a
 * user does and assert on what the form submits.
 */
export async function renderForm<T extends Record<string, unknown>>(
  defaultValues: T,
  fields: (form: AppForm) => React.ReactNode,
  options: {
    schema?: z.ZodType<unknown, T>;
    /** A form-level async validator, like a server check. */
    onSubmitAsync?: (props: { value: T }) => Promise<unknown>;
  } = {},
) {
  const onSubmit = vi.fn<(value: T) => void>();

  function Harness() {
    const form = useAppForm({
      defaultValues,
      validators: {
        ...(options.schema && { onSubmit: options.schema }),
        ...(options.onSubmitAsync && { onSubmitAsync: options.onSubmitAsync }),
      },
      onSubmit: ({ value }) => onSubmit(value as T),
    });
    return (
      <form.AppForm>
        <form.FormWrapper>
          {fields(form as unknown as AppForm)}
          <form.FormErrors />
          <form.SubmitButton>Submit</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
    );
  }

  const screen = await render(<Harness />);
  return {
    screen,
    onSubmit,
    submit: async () => {
      await screen.getByRole("button", { name: "Submit" }).click();
    },
    /** The value of the last successful submit. */
    submitted: () => onSubmit.mock.lastCall?.[0],
  };
}
