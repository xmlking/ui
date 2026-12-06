import type * as React from "react";

import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/registry/ui-sdk/components/ui/combobox";

import {
  BaseField,
  type FieldControlProps,
  type FieldOption,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type ComboboxFieldProps = FieldControlProps & {
  options: readonly FieldOption[];
  placeholder?: string;
  emptyMessage?: React.ReactNode;
  disabled?: boolean;
  /** Shows a button that clears the choice. */
  clearable?: boolean;
};

/** Picks one value from a list you can search by typing. */
export function ComboboxField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  options,
  placeholder = "Search…",
  emptyMessage = "No results.",
  disabled,
  clearable,
}: ComboboxFieldProps) {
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
      <Combobox
        disabled={disabled}
        items={options.map(({ label, value, disabled }) => ({ label, value, disabled }))}
        name={field.name}
        onOpenChange={(open) => {
          if (!open) field.handleBlur();
        }}
        onValueChange={(value) => field.handleChange((value as string | null) ?? undefined)}
        value={field.state.value ?? null}
      >
        <ComboboxInput
          aria-invalid={isFieldInvalid(field.state.meta) || undefined}
          className={classNames?.input ?? "w-full"}
          disabled={disabled}
          id={field.name}
          placeholder={placeholder}
          showClear={clearable}
        />
        <ComboboxContent>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {options.map((option) => (
              <ComboboxItem
                disabled={option.disabled}
                key={option.value}
                label={option.label}
                value={option.value}
              >
                {option.label}
              </ComboboxItem>
            ))}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </BaseField>
  );
}
