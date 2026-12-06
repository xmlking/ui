import type * as React from "react";

import { Textarea } from "@/registry/ui-sdk/components/ui/textarea";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type TextareaFieldProps = Omit<React.ComponentProps<typeof Textarea>, "value"> &
  FieldControlProps & {
    /** Shows `length / maxLength` under the field. Needs `maxLength`. */
    showCount?: boolean;
  };

export function TextareaField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  showCount,
  maxLength,
  className,
  ...props
}: TextareaFieldProps) {
  const field = useFieldContext<string | undefined>();
  const value = field.state.value ?? "";
  const count = showCount && maxLength !== undefined && (
    <span className="ms-auto tabular-nums">
      {value.length} / {maxLength}
    </span>
  );
  return (
    <BaseField
      classNames={classNames}
      description={
        count ? (
          <span className="flex gap-2">
            {description}
            {count}
          </span>
        ) : (
          description
        )
      }
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <Textarea
        aria-invalid={isFieldInvalid(field.state.meta) || undefined}
        className={classNames?.input ?? className}
        id={field.name}
        maxLength={maxLength}
        name={field.name}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        value={value}
        {...props}
      />
    </BaseField>
  );
}
