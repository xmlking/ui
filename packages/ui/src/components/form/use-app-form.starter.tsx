import { createFormHook } from "@tanstack/react-form";

import { fieldContext, formContext } from "@/registry/ui-sdk/components/form/context";
import { FormErrors } from "@/registry/ui-sdk/components/form/form-errors";
import { FormWrapper } from "@/registry/ui-sdk/components/form/form-wrapper";
import { ResetButton } from "@/registry/ui-sdk/components/form/reset-button";
import { SubmitButton } from "@/registry/ui-sdk/components/form/submit-button";

/**
 * Your form hook. Register each field you install from the registry:
 *
 *   bunx shadcn add xmlking/ui/text-field
 *
 *   import { TextField } from "@/components/form/text-field";
 *   fieldComponents: { TextField },
 *
 * Or install every field at once, with this file filled in: `bunx shadcn add xmlking/ui/form-fields`.
 */
export const { useAppForm, withForm, withFieldGroup } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {},
  formComponents: {
    FormErrors,
    FormWrapper,
    ResetButton,
    SubmitButton,
  },
});
