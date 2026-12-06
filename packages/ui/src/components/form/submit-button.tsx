import type * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { useFormContext } from "@/registry/ui-sdk/components/form/context";

export function SubmitButton({
  pending = false,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "children"> & {
  children?: React.ReactNode;
  /** Shows the spinner for work the form doesn't track, like a mutation after submit. */
  pending?: boolean;
}) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
      {([canSubmit, isSubmitting]) => {
        const busy = pending || isSubmitting;
        return (
          <Button
            aria-busy={busy || undefined}
            disabled={!canSubmit || busy}
            form={form.formId}
            type="submit"
            {...props}
          >
            {busy && <Spinner data-icon="inline-start" />}
            {children}
          </Button>
        );
      }}
    </form.Subscribe>
  );
}
