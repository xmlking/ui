import {
  MultiSelectField,
  type MultiSelectFieldProps,
} from "@/registry/ui-sdk/components/form/multi-select-field";

type TagFieldProps = Omit<MultiSelectFieldProps, "options" | "creatable"> & {
  /** Tags to suggest while typing. Any other text can still be added. */
  suggestions?: readonly string[];
};

/** Free-form `string[]` tags: type a tag and press Enter to add it. */
export function TagField({
  suggestions = [],
  placeholder = "Add a tag…",
  ...props
}: TagFieldProps) {
  return (
    <MultiSelectField
      creatable
      options={suggestions.map((tag) => ({ label: tag, value: tag }))}
      placeholder={placeholder}
      {...props}
    />
  );
}
