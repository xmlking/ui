import * as React from "react";

import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/registry/ui-sdk/components/ui/input-otp";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type OTPFieldProps = Omit<
  React.ComponentProps<typeof InputOTP>,
  "value" | "children" | "render" | "maxLength"
> &
  FieldControlProps & {
    maxLength?: number;
    /** Slots per group; groups are split by a separator. */
    groupSize?: number;
  };

export function OTPField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  maxLength = 6,
  groupSize = 3,
  ...props
}: OTPFieldProps) {
  const field = useFieldContext<string | undefined>();
  const invalid = isFieldInvalid(field.state.meta) || undefined;
  const groups = Math.ceil(maxLength / groupSize);
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <InputOTP
        aria-invalid={invalid}
        className={classNames?.input}
        id={field.name}
        maxLength={maxLength}
        name={field.name}
        onBlur={field.handleBlur}
        onValueChange={(value) => field.handleChange(value)}
        value={field.state.value ?? ""}
        {...props}
      >
        {Array.from({ length: groups }, (_, group) => {
          const start = group * groupSize;
          const end = Math.min(start + groupSize, maxLength);
          return (
            <React.Fragment key={group}>
              <InputOTPGroup>
                {Array.from({ length: end - start }, (_, slot) => (
                  <InputOTPSlot aria-invalid={invalid} index={start + slot} key={slot} />
                ))}
              </InputOTPGroup>
              {end < maxLength && <InputOTPSeparator />}
            </React.Fragment>
          );
        })}
      </InputOTP>
    </BaseField>
  );
}
