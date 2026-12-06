import type * as React from "react";

import { FieldDescription, FieldLegend, FieldSet } from "@/registry/ui-sdk/components/ui/field";

import { useFormContext } from "@/registry/ui-sdk/components/form/context";

type FormWrapperProps = Omit<React.ComponentProps<"form">, "onSubmit"> & {
  label?: string;
  description?: string;
};

/**
 * A `<form>` that submits through TanStack Form. `noValidate` turns off the browser's
 * validation bubbles, so the form's validators own every error message.
 */
export function FormWrapper({ label, description, children, ...props }: FormWrapperProps) {
  const form = useFormContext();
  return (
    <form
      id={form.formId}
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      {...props}
    >
      <FieldSet>
        {label && <FieldLegend>{label}</FieldLegend>}
        {description && <FieldDescription>{description}</FieldDescription>}
        {children}
      </FieldSet>
    </form>
  );
}
