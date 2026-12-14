import { ComboboxCreate } from "@ui-sdk/react/combobox";
import { PlusIcon } from "lucide-react";
import * as React from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/registry/ui-sdk/components/ui/avatar";
import { Button } from "@/registry/ui-sdk/components/ui/button";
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
  /** Shows only this many chips, then a "+N more" toggle. Unset shows every chip. */
  maxShownItems?: number;
};

function OptionAvatar({ option, className }: { option: FieldOption; className?: string }) {
  if (!option.image) return null;
  return (
    <Avatar aria-hidden="true" className={className} size="sm">
      <AvatarImage alt="" src={option.image} />
      <AvatarFallback className="text-[0.625rem]">{option.label.charAt(0)}</AvatarFallback>
    </Avatar>
  );
}

function OptionItem({ option }: { option: FieldOption }) {
  const id = React.useId();
  // Name the option by its label alone; the description describes it.
  return (
    <ComboboxItem
      aria-describedby={option.description ? `${id}-description` : undefined}
      aria-labelledby={option.description ? `${id}-label` : undefined}
      disabled={option.disabled}
      label={option.label}
      value={option.value}
    >
      <OptionAvatar option={option} />
      <span className="flex min-w-0 flex-col">
        <span id={`${id}-label`}>{option.label}</span>
        {option.description && (
          <span className="text-xs text-muted-foreground" id={`${id}-description`}>
            {option.description}
          </span>
        )}
      </span>
    </ComboboxItem>
  );
}

const trimText = (text: string) => text.trim();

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
  normalizeCreated = trimText,
  maxShownItems,
}: MultiSelectFieldProps) {
  const field = useFieldContext<string[] | undefined>();
  const anchor = useComboboxAnchor();
  const value = field.state.value ?? [];

  const [expanded, setExpanded] = React.useState(false);

  // Values the user created, or that arrived in the form's data, need an option to render.
  const known = new Set(options.map((option) => option.value));
  const allOptions = [
    ...options,
    ...value.filter((v) => !known.has(v)).map((v): FieldOption => ({ label: v, value: v })),
  ];
  const optionOf = (v: string) =>
    allOptions.find((option) => option.value === v) ?? { label: v, value: v };

  const collapsible = maxShownItems !== undefined && value.length > maxShownItems;
  const hiddenCount = collapsible ? value.length - maxShownItems : 0;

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
        itemToLabel={(v) => optionOf(v as string).label}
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
              (collapsible && !expanded ? values.slice(0, maxShownItems) : values).map((v) => {
                const option = optionOf(v);
                return (
                  <ComboboxChip key={v} value={v}>
                    <OptionAvatar className="size-4" option={option} />
                    {option.label}
                  </ComboboxChip>
                );
              })
            }
          </ComboboxValue>
          {collapsible && (
            <Button
              aria-expanded={expanded}
              className="h-[calc(--spacing(5.25))] px-1.5 text-muted-foreground"
              onClick={() => setExpanded(!expanded)}
              size="xs"
              type="button"
              variant="ghost"
            >
              {expanded ? "Show less" : `+${hiddenCount} more`}
            </Button>
          )}
          <ComboboxChipsInput disabled={disabled} id={field.name} placeholder={placeholder} />
        </ComboboxChips>
        <ComboboxContent anchor={anchor}>
          {!creatable && <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>}
          <ComboboxList>
            {allOptions.map((option) => (
              <OptionItem key={option.value} option={option} />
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
