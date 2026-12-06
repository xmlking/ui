import { useFormContext } from "@xmlking/ui/components/form/context";

/** Shows what the form last submitted. Examples only: it isn't part of the registry. */
export function SubmittedValues() {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => (state.isSubmitSuccessful ? state.values : undefined)}>
      {(values) =>
        values && (
          <pre className="max-h-48 overflow-auto rounded-lg bg-muted p-3 text-xs">
            {JSON.stringify(values, replacer, 2)}
          </pre>
        )
      }
    </form.Subscribe>
  );
}

function replacer(_key: string, value: unknown) {
  if (value === undefined) return "undefined";
  if (typeof File !== "undefined" && value instanceof File) return `File(${value.name})`;
  return value;
}
