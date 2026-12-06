import { createFormHook } from "@tanstack/react-form";
import { CircleAlertIcon } from "lucide-react";

import { Alert, AlertTitle } from "@/registry/ui-sdk/components/ui/alert";

import { CheckboxField } from "@/registry/ui-sdk/components/form/checkbox-field";
import {
  fieldContext,
  formContext,
  useFormContext,
} from "@/registry/ui-sdk/components/form/context";
import { FormWrapper } from "@/registry/ui-sdk/components/form/form-wrapper";
import { NumberField } from "@/registry/ui-sdk/components/form/number-field";
import { PasswordField } from "@/registry/ui-sdk/components/form/password-field";
import { SelectField } from "@/registry/ui-sdk/components/form/select-field";
import { SubmitButton } from "@/registry/ui-sdk/components/form/submit-button";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";
import { PasswordStrengthMeter } from "@/registry/ui-sdk/components/auth/password-strength";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage, isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";

/** The server's answer to a submit, shown above the submit button. */
export function FormError() {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
      {(error) =>
        typeof error === "string" && (
          <Alert variant="destructive">
            <CircleAlertIcon />
            <AlertTitle>{error}</AlertTitle>
          </Alert>
        )
      }
    </form.Subscribe>
  );
}

/** The strength of the new password in the form's field `name`, when the meter is on. */
export function PasswordStrength({ name }: { name: string }) {
  const form = useFormContext();
  return (
    <form.Subscribe selector={(state) => (state.values as Record<string, unknown>)[name]}>
      {(value) => <PasswordStrengthMeter password={typeof value === "string" ? value : ""} />}
    </form.Subscribe>
  );
}

/**
 * The auth views' own form hook, with only the fields they use, so they work whichever fields
 * the app registers in its use-app-form.tsx.
 */
export const { useAppForm: useAuthForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { CheckboxField, NumberField, PasswordField, SelectField, TextField },
  formComponents: { FormError, FormWrapper, PasswordStrength, SubmitButton },
});

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Checks the auth fields before anything is sent, with the suite's messages. */
export function useAuthValidators() {
  const { emailAndPassword } = useAuth();
  const { validation } = useLocalization();
  return {
    name: (value: string) => (value.trim() ? undefined : validation.nameRequired),
    email: (value: string) =>
      !value.trim()
        ? validation.emailRequired
        : EMAIL.test(value.trim())
          ? undefined
          : validation.invalidEmail,
    password: (value: string) => (value ? undefined : validation.passwordRequired),
    newPassword: (value: string) =>
      !value
        ? validation.passwordRequired
        : value.length < emailAndPassword.minPasswordLength
          ? format(validation.passwordTooShort, { min: emailAndPassword.minPasswordLength })
          : value.length > emailAndPassword.maxPasswordLength
            ? format(validation.passwordTooLong, { max: emailAndPassword.maxPasswordLength })
            : undefined,
  };
}

/** Drops the checks that pass, so a form validator only reports the fields that fail. */
export function fieldErrors(errors: Record<string, string | undefined>) {
  const failed = Object.entries(errors).filter((entry): entry is [string, string] =>
    Boolean(entry[1]),
  );
  return failed.length ? { fields: Object.fromEntries(failed) } : undefined;
}

const FIELD_OF_CODE: Record<string, string> = {
  INVALID_EMAIL: "email",
  USER_ALREADY_EXISTS: "email",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "email",
  PASSWORD_TOO_SHORT: "password",
  PASSWORD_TOO_LONG: "password",
  INVALID_PASSWORD: "password",
};

/**
 * A failed call as an `onSubmitAsync` answer: on the field it's about, like an email that's
 * taken, else on the form. Either clears once the user edits a field. `fields` maps error
 * codes to a form's own field names, like `{ INVALID_PASSWORD: "currentPassword" }`.
 */
export function useSubmitError(fields: Record<string, string> = {}) {
  const { localization } = useAuth();
  return (error: unknown) => {
    const message = errorMessage(error, localization);
    const code = isAuthError(error) ? error.code : undefined;
    const field = code ? (fields[code] ?? FIELD_OF_CODE[code]) : undefined;
    return field ? { fields: { [field]: message } } : { form: message, fields: {} };
  };
}
