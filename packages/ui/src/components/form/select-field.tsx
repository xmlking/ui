import type * as React from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/registry/ui-sdk/components/ui/select";

import {
  BaseField,
  type FieldControlProps,
  type FieldOption,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type SelectFieldProps = FieldControlProps & {
  options: readonly FieldOption[];
  placeholder?: string;
  disabled?: boolean;
  size?: React.ComponentProps<typeof SelectTrigger>["size"];
};

/** Picks one value from a short list. For long or searchable lists use `ComboboxField`. */
export function SelectField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  options,
  placeholder = "Select…",
  disabled,
  size,
}: SelectFieldProps) {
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
      <Select
        disabled={disabled}
        items={options.map(({ label, value, disabled }) => ({ label, value, disabled }))}
        name={field.name}
        onOpenChange={(open) => {
          if (!open) field.handleBlur();
        }}
        onValueChange={(value) => field.handleChange((value as string | null) ?? undefined)}
        value={field.state.value ?? null}
      >
        <SelectTrigger
          aria-invalid={isFieldInvalid(field.state.meta) || undefined}
          className={classNames?.input ?? "w-full"}
          id={field.name}
          size={size}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        {/* The style's duration-100 transitions every property (transition-property defaults to all), so the origin eases in and the popup drifts as it opens; transition-none leaves only its keyframe animation. */}
        <SelectContent className="transition-none data-starting-style:opacity-0">
          {options.map((option) => (
            <SelectItem disabled={option.disabled} key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </BaseField>
  );
}
