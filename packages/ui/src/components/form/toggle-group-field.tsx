import type * as React from "react";

import { ToggleGroup, ToggleGroupItem } from "@/registry/ui-sdk/components/ui/toggle-group";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type ToggleOption = {
  /** Shown in the toggle; use an icon with `aria-label` for icon-only toggles. */
  label: React.ReactNode;
  value: string;
  "aria-label"?: string;
  disabled?: boolean;
};

type ToggleGroupFieldProps = Omit<
  React.ComponentProps<typeof ToggleGroup>,
  "value" | "onValueChange" | "children" | "multiple"
> &
  FieldControlProps & {
    options: readonly ToggleOption[];
  } & (
    | { /** The value is one `string`. */ multiple?: false }
    | { /** The value is a `string[]`. */ multiple: true }
  );

/** Single or multiple choice from a row of toggles. */
export function ToggleGroupField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  options,
  multiple = false,
  ...props
}: ToggleGroupFieldProps) {
  const field = useFieldContext<string | string[] | undefined>();
  const current = field.state.value;
  const value = Array.isArray(current) ? current : current ? [current] : [];
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <ToggleGroup
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        aria-label={label}
        className={classNames?.input}
        id={field.name}
        multiple={multiple}
        onBlur={field.handleBlur}
        onValueChange={(next) => field.handleChange(multiple ? next : next[0])}
        value={value}
        {...props}
      >
        {options.map((option) => (
          <ToggleGroupItem
            aria-label={
              option["aria-label"] ?? (typeof option.label === "string" ? option.label : undefined)
            }
            disabled={option.disabled}
            key={option.value}
            value={option.value}
          >
            {option.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </BaseField>
  );
}
