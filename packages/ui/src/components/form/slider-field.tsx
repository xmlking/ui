import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
} from "@ui-sdk/react/slider";
import { cn } from "cn";
import type * as React from "react";

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/registry/ui-sdk/components/ui/field";

import {
  type FieldControlProps,
  isFieldInvalid,
  toFieldErrors,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type SliderFieldProps = Omit<
  React.ComponentProps<typeof Slider>,
  "value" | "defaultValue" | "onValueChange" | "children"
> &
  Omit<FieldControlProps, "tooltip" | "tooltipSide" | "tooltipAlign"> & {
    /** Formats the value shown beside the label. Pass `false` to hide it. */
    formatValue?: false | ((value: number | number[]) => React.ReactNode);
    /** Names each thumb of a range for screen readers. Defaults to "minimum" and "maximum". */
    thumbLabels?: readonly string[];
  };

const formatSliderValue = (value: number | number[]) =>
  Array.isArray(value) ? value.join(" – ") : value;

/**
 * A single value (`number`) or, with a `[start, end]` default, a range (`number[]`).
 *
 * Built on the UI SDK parts, with the nova slider's styles: the nova `Slider` wrapper
 * gives its thumbs no `index`, so every thumb of a range shows the first value.
 */
export function SliderField({
  label,
  description,
  classNames,
  min = 0,
  max = 100,
  formatValue = formatSliderValue,
  thumbLabels = ["minimum", "maximum"],
  className,
  ...props
}: SliderFieldProps) {
  const field = useFieldContext<number | number[] | undefined>();
  const invalid = isFieldInvalid(field.state.meta);
  const value = field.state.value ?? min;
  const thumbs = Array.isArray(value) ? value.length : 1;
  return (
    <Field className={classNames?.base} data-invalid={invalid || undefined}>
      <div className="flex items-center justify-between gap-2">
        <FieldLabel className={classNames?.label} htmlFor={field.name}>
          {label}
        </FieldLabel>
        {formatValue && (
          <output className="text-sm text-muted-foreground tabular-nums" htmlFor={field.name}>
            {formatValue(value)}
          </output>
        )}
      </div>
      <Slider
        aria-invalid={invalid || undefined}
        className={cn("data-horizontal:w-full data-vertical:h-full", classNames?.input, className)}
        id={field.name}
        max={max}
        min={min}
        name={field.name}
        onBlur={field.handleBlur}
        onValueChange={(next) => field.handleChange(next)}
        value={value}
        {...props}
      >
        <SliderControl className="relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col">
          <SliderTrack className="relative grow overflow-hidden rounded-full bg-muted select-none data-horizontal:h-1 data-horizontal:w-full data-vertical:h-full data-vertical:w-1">
            <SliderIndicator className="bg-primary select-none data-horizontal:h-full data-vertical:w-full" />
          </SliderTrack>
          {Array.from({ length: thumbs }, (_, index) => (
            <SliderThumb
              aria-label={
                thumbs === 1 ? label : `${label} ${thumbLabels[index] ?? String(index + 1)}`
              }
              className="relative block size-3 shrink-0 rounded-full border border-ring bg-white ring-ring/50 transition-[color,box-shadow] select-none after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 disabled:pointer-events-none disabled:opacity-50"
              index={index}
              key={index}
            />
          ))}
        </SliderControl>
      </Slider>
      {description && (
        <FieldDescription className={classNames?.description}>{description}</FieldDescription>
      )}
      {invalid && (
        <FieldError className={classNames?.error} errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </Field>
  );
}
