import type * as React from "react";

import { Input } from "@/registry/ui-sdk/components/ui/input";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type TextFieldProps = Omit<React.ComponentProps<typeof Input>, "type" | "value"> &
  FieldControlProps & {
    type?: "text" | "email" | "url" | "tel" | "search";
  };

export function TextField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  type = "text",
  className,
  ...props
}: TextFieldProps) {
  const field = useFieldContext<string | undefined>();
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <Input
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        className={classNames?.input ?? className}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onValueChange={(value) => field.handleChange(value)}
        type={type}
        value={field.state.value ?? ""}
        {...props}
      />
    </BaseField>
  );
}
