import { CalendarIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Calendar } from "@/registry/ui-sdk/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/registry/ui-sdk/components/ui/popover";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

/** Dates are ISO strings like `"2026-12-05"`: validate them with `z.iso.date()`. */
export type DateFieldValue = {
  single: string;
  multiple: string[];
  range: [string, string];
};

type Mode = keyof DateFieldValue;

type DateFieldProps = FieldControlProps &
  Pick<
    React.ComponentProps<typeof Calendar>,
    "min" | "max" | "unavailable" | "months" | "minDays" | "maxDays" | "weekStartsOn"
  > & {
    mode?: Mode;
    /**
     * `"dropdown"` swaps the month heading for month and year selects, for dates far off like a
     * birthday. The years run from `min` to `max`, or 10 either side without them. Defaults
     * to `"label"`.
     */
    captionLayout?: React.ComponentProps<typeof Calendar>["captionLayout"];
    placeholder?: string;
    disabled?: boolean;
    /** Formats a single date for the trigger. Defaults to the locale's medium date. */
    formatDate?: (date: string) => string;
    /** Closes the popup once a date (or both ends of a range) is picked. Defaults to true. */
    closeOnSelect?: boolean;
  };

const mediumDate = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

/** Formats an ISO date in local time: `new Date("2026-12-05")` would read it as UTC. */
export function formatISODate(date: string) {
  const [year, month, day] = date.split("-").map(Number);
  return mediumDate.format(new Date(year ?? 0, (month ?? 1) - 1, day ?? 1));
}

function describe(value: unknown, mode: Mode, format: (date: string) => string) {
  if (mode === "single") return typeof value === "string" && value ? format(value) : undefined;
  if (!Array.isArray(value) || value.length === 0) return undefined;
  if (mode === "range") return value.map((date: string) => format(date)).join(" – ");
  return value.length > 2
    ? `${value.length} dates`
    : value.map((date: string) => format(date)).join(", ");
}

export function DateField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  mode = "single",
  placeholder = "Pick a date",
  disabled,
  formatDate = formatISODate,
  closeOnSelect: closeOnSelectProp,
  ...calendarProps
}: DateFieldProps) {
  const field = useFieldContext<DateFieldValue[Mode] | undefined>();
  const [open, setOpen] = React.useState(false);
  const closeOnSelect = closeOnSelectProp ?? mode !== "multiple";
  const text = describe(field.state.value, mode, formatDate);
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <Popover
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) field.handleBlur();
        }}
        open={open}
      >
        <PopoverTrigger
          aria-invalid={isFieldInvalid(field.state.meta) || undefined}
          className={classNames?.input ?? "w-full justify-start font-normal"}
          data-empty={text ? undefined : ""}
          disabled={disabled}
          id={field.name}
          render={<Button variant="outline" />}
        >
          <CalendarIcon data-icon="inline-start" />
          <span className="truncate in-data-empty:text-muted-foreground">
            {text ?? placeholder}
          </span>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            {...calendarProps}
            mode={mode}
            onValueChange={(next) => {
              field.handleChange((next ?? undefined) as DateFieldValue[Mode] | undefined);
              if (closeOnSelect && next !== null) setOpen(false);
            }}
            value={(field.state.value ?? null) as React.ComponentProps<typeof Calendar>["value"]}
          />
        </PopoverContent>
      </Popover>
    </BaseField>
  );
}
