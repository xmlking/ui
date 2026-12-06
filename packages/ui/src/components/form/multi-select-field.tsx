import { ComboboxCreate } from "@ui-sdk/react/combobox";
import { PlusIcon } from "lucide-react";
import * as React from "react";

import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
  useComboboxAnchor,
} from "@/registry/ui-sdk/components/ui/combobox";

import {
  BaseField,
  type FieldControlProps,
  type FieldOption,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

export type MultiSelectFieldProps = FieldControlProps & {
  options: readonly FieldOption[];
  placeholder?: string;
  emptyMessage?: React.ReactNode;
  disabled?: boolean;
  /** The most values that can be chosen; other options disable once it's reached. */
  maxSelected?: number;
  /** Lets the user add a value that isn't in `options` by typing it. */
  creatable?: boolean;
  /** Shortest text offered as a new value. Defaults to 1. */
  minCreateLength?: number;
  /** Normalizes typed text before it's added, e.g. `(text) => text.trim().toLowerCase()`. */
  normalizeCreated?: (text: string) => string;
};

/** Picks several values, shown as removable chips. */
export function MultiSelectField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  options,
  placeholder = "Add…",
  emptyMessage = "No results.",
  disabled,
  maxSelected,
  creatable,
  minCreateLength = 1,
  normalizeCreated = (text) => text.trim(),
}: MultiSelectFieldProps) {
  const field = useFieldContext<string[] | undefined>();
  const anchor = useComboboxAnchor();
  const value = field.state.value ?? [];

  // Values the user created, or that arrived in the form's data, need an option to render.
  const allOptions = React.useMemo(() => {
    const known = new Set(options.map((option) => option.value));
    const extra = value
      .filter((v) => !known.has(v))
      .map((v): FieldOption => ({ label: v, value: v }));
    return [...options, ...extra];
  }, [options, value]);
  const labelOf = React.useCallback(
    (v: string) => allOptions.find((option) => option.value === v)?.label ?? v,
    [allOptions],
  );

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
        itemToLabel={(v) => labelOf(v as string)}
        maxSelected={maxSelected}
        multiple
        name={field.name}
        onOpenChange={(open) => {
          if (!open) field.handleBlur();
        }}
        onValueChange={(next) => field.handleChange(next as string[])}
        value={value}
      >
        <ComboboxChips
          aria-invalid={isFieldInvalid(field.state.meta) || undefined}
          className={classNames?.input}
          ref={anchor}
        >
          <ComboboxValue>
            {(values: string[]) =>
              values.map((v) => (
                <ComboboxChip key={v} value={v}>
                  {labelOf(v)}
                </ComboboxChip>
              ))
            }
          </ComboboxValue>
          <ComboboxChipsInput disabled={disabled} id={field.name} placeholder={placeholder} />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          {!creatable && <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>}
          <ComboboxList>
            {allOptions.map((option) => (
              <ComboboxItem
                disabled={option.disabled}
                key={option.value}
                label={option.label}
                value={option.value}
              >
                {option.label}
              </ComboboxItem>
            ))}
            {creatable && (
              <ComboboxCreate
                className="relative flex w-full cursor-default items-center gap-2 rounded-md py-1 pr-8 pl-1.5 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground [&_svg]:size-4 [&_svg]:shrink-0"
                minLength={minCreateLength}
                onCreate={(query) => {
                  const created = normalizeCreated(query);
                  if (created && !value.includes(created)) {
                    field.handleChange([...value, created]);
                  }
                }}
              >
                {(state) => (
                  <>
                    <PlusIcon aria-hidden="true" />
                    Add “{normalizeCreated(state.query)}”
                  </>
                )}
              </ComboboxCreate>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </BaseField>
  );
}
