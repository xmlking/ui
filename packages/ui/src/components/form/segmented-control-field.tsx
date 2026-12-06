import type * as React from "react";

import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/registry/ui-sdk/components/sumo/segmented-control";

import {
  BaseField,
  type FieldControlProps,
  type FieldOption,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type SegmentedControlFieldProps = Omit<
  React.ComponentProps<typeof SegmentedControl>,
  "value" | "onValueChange" | "children"
> &
  FieldControlProps & {
    options: readonly (Omit<FieldOption, "label" | "description"> & {
      label: React.ReactNode;
      "aria-label"?: string;
    })[];
  };

export function SegmentedControlField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  options,
  ...props
}: SegmentedControlFieldProps) {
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
      <SegmentedControl
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        aria-label={label}
        className={classNames?.input}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onValueChange={(value) => field.handleChange(value ?? undefined)}
        value={field.state.value ?? null}
        {...props}
      >
        {options.map((option) => (
          <SegmentedControlItem
            aria-label={option["aria-label"]}
            disabled={option.disabled}
            key={option.value}
            value={option.value}
          >
            {option.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>
    </BaseField>
  );
}
