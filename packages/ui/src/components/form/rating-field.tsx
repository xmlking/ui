import type * as React from "react";

import { Rating } from "@/registry/ui-sdk/components/sumo/rating";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type RatingFieldProps = Omit<React.ComponentProps<typeof Rating>, "value" | "onValueChange"> &
  FieldControlProps;

export function RatingField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  ...props
}: RatingFieldProps) {
  const field = useFieldContext<number | undefined>();
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <Rating
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        aria-label={label}
        className={classNames?.input}
        id={field.name}
        name={field.name}
        onBlur={field.handleBlur}
        onValueChange={(value) => field.handleChange(value ?? undefined)}
        value={field.state.value ?? null}
        {...props}
      />
    </BaseField>
  );
}
