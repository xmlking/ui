import type * as React from "react";

import { Input } from "@/registry/ui-sdk/components/ui/input";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type NumberFieldProps = Omit<React.ComponentProps<typeof Input>, "type" | "value"> &
  FieldControlProps;

/** An empty input sets the value to `undefined`, never `NaN`. */
export function NumberField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  className,
  ...props
}: NumberFieldProps) {
  const field = useFieldContext<number | undefined>();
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
        inputMode="decimal"
        name={field.name}
        onBlur={field.handleBlur}
        onValueChange={(value) => {
          const number = Number(value);
          field.handleChange(value.trim() === "" || Number.isNaN(number) ? undefined : number);
        }}
        type="number"
        value={field.state.value === undefined ? "" : String(field.state.value)}
        {...props}
      />
    </BaseField>
  );
}
