import { useFieldContext } from "@/registry/ui-sdk/components/form/context";

/** Carries a value the user doesn't edit, such as an id, in the native form submission. */
export function HiddenField() {
  const field = useFieldContext<string | number | undefined>();
  return <input name={field.name} type="hidden" value={field.state.value ?? ""} />;
}
