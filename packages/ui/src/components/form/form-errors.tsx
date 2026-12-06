import { CircleAlertIcon } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/registry/ui-sdk/components/ui/alert";

import { useFormContext } from "@/registry/ui-sdk/components/form/context";

type Issue = { message?: string };

/** Flattens TanStack Form's form-level errors (a schema's field map, or plain messages). */
export function flattenFormErrors(errors: readonly unknown[]) {
  return errors.flatMap((error): { field?: string; message: string }[] => {
    if (!error) return [];
    if (typeof error === "string") return [{ message: error }];
    if (typeof error !== "object") return [];
    if ("message" in error && typeof error.message === "string") {
      return [{ message: error.message }];
    }
    return Object.entries(error).flatMap(([field, issues]) =>
      (Array.isArray(issues) ? (issues as Issue[]) : [])
        .filter((issue) => issue?.message)
        .map((issue) => ({ field, message: issue.message as string })),
    );
  });
}

/** A summary of every error in the form, shown after a failed submit. */
export function FormErrors({ title = "Please fix the following" }: { title?: string }) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.errors}>
      {(errors) => {
        const messages = flattenFormErrors(errors);
        if (messages.length === 0) return null;
        return (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>{title}</AlertTitle>
            <AlertDescription>
              <ul className="list-inside list-disc">
                {messages.map(({ field, message }) => (
                  <li key={`${field}:${message}`}>
                    {field && <strong>{field}: </strong>}
                    {message}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        );
      }}
    </form.Subscribe>
  );
}
