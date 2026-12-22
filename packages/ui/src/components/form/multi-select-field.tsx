import { ComboboxCreate } from "@ui-sdk/react/combobox";
import { cn } from "cn";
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
  /** The most values that can be chosen; other options disable once it's reached. Shows an `n/max` counter. */
  maxSelected?: number;
  /** Lets the user add a value that isn't in `options` by typing it, then Enter, a comma or a semicolon. */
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

/** Pasted text with one of these is split into several values. */
const SEPARATORS = /[,;\n\t]+/;
/** Keys that add the typed text as a value. */
const SEPARATOR_KEYS = new Set([",", ";"]);

const sameText = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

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
  const [query, setQuery] = React.useState("");
  const full = maxSelected !== undefined && value.length >= maxSelected;

  // Values the user created, or that arrived in the form's data, need an option to render.
  const known = new Set(options.map((option) => option.value));
  const allOptions = [
    ...options,
    ...value.filter((v) => !known.has(v)).map((v): FieldOption => ({ label: v, value: v })),
  ];
  const optionOf = (v: string) =>
    allOptions.find((option) => option.value === v) ?? { label: v, value: v };

  // The value typed or pasted text adds: an option whose label or value matches it in any case,
  // or else the normalized text itself.
  function resolve(text: string) {
    const created = normalizeCreated(text);
    if (created.length < Math.max(1, minCreateLength)) return undefined;
    const option = options.find(
      (o) => !o.disabled && (sameText(o.label, created) || sameText(o.value, created)),
    );
    return option?.value ?? created;
  }
  const chosen = (v: string) => value.find((existing) => sameText(existing, v));

  // Points at the chip of a value the user tried to add again.
  function shake(v: string) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    anchor.current
      ?.querySelector(`[data-value="${CSS.escape(v)}"]`)
      ?.animate(
        { translate: ["0", "-4px", "4px", "-2px", "0"] },
        { duration: 300, easing: "ease-in-out" },
      );
  }

  // Adds typed or created text, or shakes the chip it duplicates.
  function add(text: string) {
    const created = resolve(text);
    if (!created) return;
    const existing = chosen(created);
    if (existing) shake(existing);
    else if (!full) field.handleChange([...value, created]);
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (!creatable || !SEPARATOR_KEYS.has(event.key) || event.nativeEvent.isComposing) return;
    event.preventDefault();
    add(query);
    setQuery("");
  }

  function handlePaste(event: React.ClipboardEvent<HTMLInputElement>) {
    const text = event.clipboardData.getData("text/plain");
    if (!creatable || !SEPARATORS.test(text)) return;
    event.preventDefault();
    const next = [...value];
    for (const piece of text.split(SEPARATORS)) {
      if (maxSelected !== undefined && next.length >= maxSelected) break;
      const v = resolve(piece);
      if (v && !next.some((existing) => sameText(existing, v))) next.push(v);
    }
    if (next.length > value.length) field.handleChange(next);
  }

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
        onQueryChange={setQuery}
        query={query}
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
                  <ComboboxChip data-value={v} key={v} value={v}>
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
          <ComboboxChipsInput
            disabled={disabled}
            id={field.name}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={full ? "Limit reached" : placeholder}
          />
          {maxSelected !== undefined && (
            <span
              className={cn(
                "ms-auto pe-1 text-xs text-muted-foreground tabular-nums",
                full && "font-medium text-foreground",
              )}
              data-slot="multi-select-counter"
            >
              {value.length}/{maxSelected}
            </span>
          )}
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
                onCreate={add}
              >
                {(state) => {
                  const created = resolve(state.query);
                  return created && chosen(created) ? (
                    <>“{normalizeCreated(state.query)}” is already added</>
                  ) : (
                    <>
                      <PlusIcon aria-hidden="true" />
                      Add “{normalizeCreated(state.query)}”
                    </>
                  );
                }}
              </ComboboxCreate>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </BaseField>
  );
}
