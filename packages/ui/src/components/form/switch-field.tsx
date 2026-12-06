import type * as React from "react";

import { Switch } from "@/registry/ui-sdk/components/ui/switch";

import {
  BaseAltField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type SwitchFieldProps = Omit<React.ComponentProps<typeof Switch>, "checked" | "onCheckedChange"> &
  FieldControlProps;

export function SwitchField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  ...props
}: SwitchFieldProps) {
  const field = useFieldContext<boolean | undefined>();
  return (
    <BaseAltField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <Switch
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        checked={field.state.value ?? false}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onCheckedChange={(checked) => field.handleChange(checked)}
        {...props}
      />
    </BaseAltField>
  );
}
