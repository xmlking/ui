import type * as React from "react";

import { Checkbox } from "@/registry/ui-sdk/components/ui/checkbox";

import {
  BaseAltField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type CheckboxFieldProps = Omit<
  React.ComponentProps<typeof Checkbox>,
  "checked" | "onCheckedChange"
> &
  FieldControlProps;

export function CheckboxField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  ...props
}: CheckboxFieldProps) {
  const field = useFieldContext<boolean | undefined>();
  return (
    <BaseAltField
      classNames={classNames}
      controlFirst
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <Checkbox
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        checked={field.state.value ?? false}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onCheckedChange={(checked) => field.handleChange(checked === true)}
        {...props}
      />
    </BaseAltField>
  );
}
