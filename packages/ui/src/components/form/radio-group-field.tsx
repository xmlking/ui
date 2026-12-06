import type * as React from "react";

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@/registry/ui-sdk/components/ui/field";
import { RadioGroup, RadioGroupItem } from "@/registry/ui-sdk/components/ui/radio-group";

import {
  type FieldControlProps,
  type FieldOption,
  isFieldInvalid,
  toFieldErrors,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type RadioGroupFieldProps = Omit<
  React.ComponentProps<typeof RadioGroup>,
  "value" | "onValueChange" | "children"
> &
  Omit<FieldControlProps, "tooltip" | "tooltipSide" | "tooltipAlign"> & {
    options: readonly FieldOption[];
    /** `card` renders each option as a bordered, selectable card. */
    variant?: "list" | "card";
  };

export function RadioGroupField({
  label,
  description,
  classNames,
  options,
  variant = "list",
  ...props
}: RadioGroupFieldProps) {
  const field = useFieldContext<string | undefined>();
  const invalid = isFieldInvalid(field.state.meta);
  return (
    <FieldSet className={classNames?.base} data-invalid={invalid || undefined}>
      <FieldLegend className={classNames?.label} variant="label">
        {label}
      </FieldLegend>
      {description && (
        <FieldDescription className={classNames?.description}>{description}</FieldDescription>
      )}
      <RadioGroup
        aria-invalid={invalid || undefined}
        name={field.name}
        onValueChange={(value) => {
          field.handleChange(value ?? undefined);
          field.handleBlur();
        }}
        value={field.state.value ?? null}
        {...props}
      >
        {options.map((option) => {
          const id = `${field.name}-${option.value}`;
          const item = (
            <RadioGroupItem
              aria-invalid={invalid || undefined}
              disabled={option.disabled}
              id={id}
              value={option.value}
            />
          );
          if (variant === "card") {
            return (
              <FieldLabel htmlFor={id} key={option.value}>
                <Field data-invalid={invalid || undefined} orientation="horizontal">
                  <FieldContent>
                    <FieldTitle>{option.label}</FieldTitle>
                    {option.description && (
                      <FieldDescription>{option.description}</FieldDescription>
                    )}
                  </FieldContent>
                  {item}
                </Field>
              </FieldLabel>
            );
          }
          return (
            <Field data-invalid={invalid || undefined} key={option.value} orientation="horizontal">
              {item}
              <FieldContent>
                <FieldLabel className="font-normal" htmlFor={id}>
                  {option.label}
                </FieldLabel>
                {option.description && <FieldDescription>{option.description}</FieldDescription>}
              </FieldContent>
            </Field>
          );
        })}
      </RadioGroup>
      {invalid && (
        <FieldError className={classNames?.error} errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </FieldSet>
  );
}
