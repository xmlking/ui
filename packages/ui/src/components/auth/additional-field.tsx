import { CheckboxField } from "@/registry/ui-sdk/components/form/checkbox-field";
import { useFieldContext } from "@/registry/ui-sdk/components/form/context";
import { DateField } from "@/registry/ui-sdk/components/form/date-field";
import { NumberField } from "@/registry/ui-sdk/components/form/number-field";
import { SelectField } from "@/registry/ui-sdk/components/form/select-field";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import {
  type AuthField,
  type AuthFieldValue,
  type DateAuthField,
  dateFieldRange,
} from "@/registry/ui-sdk/lib/auth/fields";
import { format } from "@/registry/ui-sdk/lib/auth/localization";

/**
 * The control for one additional field, by its `type`. Render it inside the form's
 * `<form.AppField name={field.name}>`, which it reads its value from.
 */
export function AdditionalField({ field }: { field: AuthField }) {
  const common = { label: field.label, description: field.description };
  switch (field.type) {
    case "boolean":
      return <CheckboxField {...common} />;
    case "number":
      return (
        <NumberField {...common} max={field.max} min={field.min} placeholder={field.placeholder} />
      );
    case "select":
      return <SelectField {...common} options={field.options} placeholder={field.placeholder} />;
    case "date":
      return <AdditionalDateField field={field} />;
    default:
      return (
        <TextField {...common} autoComplete={field.autoComplete} placeholder={field.placeholder} />
      );
  }
}

/**
 * A date with month and year selects, so a birthday is a few clicks away. Its years run 100
 * back to 10 ahead, and stretch to take in a stored date outside them.
 */
function AdditionalDateField({ field }: { field: DateAuthField }) {
  const { common } = useLocalization();
  const { state } = useFieldContext<AuthFieldValue>();
  const { min, max } = dateFieldRange(field, state.value);
  return (
    <DateField
      captionLayout="dropdown"
      description={field.description}
      label={field.label}
      max={max}
      min={min}
      placeholder={field.placeholder ?? common.datePlaceholder}
    />
  );
}

/** Checks an additional field's value: filled in when required, in range, then its own check. */
export function useAdditionalFieldCheck() {
  const { validation } = useLocalization();
  return (field: AuthField, value: AuthFieldValue): string | undefined => {
    const empty =
      value === undefined || value === false || (typeof value === "string" && !value.trim());
    if (empty)
      return field.required ? format(validation.required, { field: field.label }) : undefined;
    if (field.type === "number" && typeof value === "number") {
      if (field.min !== undefined && value < field.min) {
        return format(validation.numberTooSmall, { min: field.min });
      }
      if (field.max !== undefined && value > field.max) {
        return format(validation.numberTooLarge, { max: field.max });
      }
      return field.validate?.(value);
    }
    if (field.type === undefined || field.type === "string") return field.validate?.(String(value));
    return undefined;
  };
}
