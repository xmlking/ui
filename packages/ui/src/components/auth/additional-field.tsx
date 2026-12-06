import { CheckboxField } from "@/registry/ui-sdk/components/form/checkbox-field";
import { NumberField } from "@/registry/ui-sdk/components/form/number-field";
import { SelectField } from "@/registry/ui-sdk/components/form/select-field";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import type { AuthField, AuthFieldValue } from "@/registry/ui-sdk/lib/auth/fields";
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
    default:
      return (
        <TextField {...common} autoComplete={field.autoComplete} placeholder={field.placeholder} />
      );
  }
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
