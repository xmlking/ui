import { EyeIcon, EyeOffIcon } from "lucide-react";
import * as React from "react";

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/registry/ui-sdk/components/ui/input-group";

import {
  BaseField,
  type FieldControlProps,
  isFieldInvalid,
} from "@/registry/ui-sdk/components/form/base-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

type PasswordFieldProps = Omit<React.ComponentProps<typeof InputGroupInput>, "type" | "value"> &
  FieldControlProps;

export function PasswordField({
  label,
  description,
  classNames,
  tooltip,
  tooltipSide,
  tooltipAlign,
  ...props
}: PasswordFieldProps) {
  const field = useFieldContext<string | undefined>();
  const [visible, setVisible] = React.useState(false);
  return (
    <BaseField
      classNames={classNames}
      description={description}
      label={label}
      tooltip={tooltip}
      tooltipAlign={tooltipAlign}
      tooltipSide={tooltipSide}
    >
      <InputGroup className={classNames?.input}>
        <InputGroupInput
          aria-invalid={isFieldInvalid(field.state.meta) || undefined}
          autoComplete="current-password"
          id={field.name}
          name={field.name}
          onBlur={field.handleBlur}
          onValueChange={(value) => field.handleChange(value)}
          type={visible ? "text" : "password"}
          value={field.state.value ?? ""}
          {...props}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label={visible ? "Hide password" : "Show password"}
            aria-pressed={visible}
            onClick={() => setVisible((v) => !v)}
            size="icon-xs"
          >
            {visible ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </BaseField>
  );
}
