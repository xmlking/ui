import { CheckboxGroup } from "@ui-sdk/react/checkbox";
import type * as React from "react";

import { Checkbox } from "@/registry/ui-sdk/components/ui/checkbox";
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/registry/ui-sdk/components/ui/field";

import {
  type FieldControlProps,
  type FieldOption,
  isFieldInvalid,
  toFieldErrors,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type CheckboxGroupFieldProps = Omit<
  React.ComponentProps<typeof CheckboxGroup>,
  "value" | "onValueChange" | "children"
> &
  Omit<FieldControlProps, "tooltip" | "tooltipSide" | "tooltipAlign"> & {
    options: readonly FieldOption[];
  };

/** A list of checkboxes whose checked values make up a `string[]`. */
export function CheckboxGroupField({
  label,
  description,
  classNames,
  options,
  ...props
}: CheckboxGroupFieldProps) {
  const field = useFieldContext<string[] | undefined>();
  const invalid = isFieldInvalid(field.state.meta);
  return (
    <FieldSet className={classNames?.base} data-invalid={invalid || undefined}>
      <FieldLegend className={classNames?.label} variant="label">
        {label}
      </FieldLegend>
      {description && (
        <FieldDescription className={classNames?.description}>{description}</FieldDescription>
      )}
      <CheckboxGroup
        className="flex flex-col gap-3"
        name={field.name}
        onValueChange={(value) => {
          field.handleChange(value);
          field.handleBlur();
        }}
        value={field.state.value ?? []}
        {...props}
      >
        {options.map((option) => {
          const id = `${field.name}-${option.value}`;
          return (
            <Field data-invalid={invalid || undefined} key={option.value} orientation="horizontal">
              <Checkbox
                aria-invalid={invalid || undefined}
                disabled={option.disabled}
                id={id}
                value={option.value}
              />
              <FieldContent>
                <FieldLabel className="font-normal" htmlFor={id}>
                  {option.label}
                </FieldLabel>
                {option.description && <FieldDescription>{option.description}</FieldDescription>}
              </FieldContent>
            </Field>
          );
        })}
      </CheckboxGroup>
      {invalid && (
        <FieldError className={classNames?.error} errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </FieldSet>
  );
}
