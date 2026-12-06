import type * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";

import { useFormContext } from "@/registry/ui-sdk/components/form/context";

export function ResetButton({ children, ...props }: React.ComponentProps<typeof Button>) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => [state.isDirty, state.isSubmitting] as const}>
      {([isDirty, isSubmitting]) => (
        <Button
          disabled={!isDirty || isSubmitting}
          onClick={() => form.reset()}
          type="button"
          variant="outline"
          {...props}
        >
          {children}
        </Button>
      )}
    </form.Subscribe>
  );
}
