import { useNavigate } from "@tanstack/react-router";
import * as React from "react";

import { buttonVariants } from "@/registry/ui-sdk/components/ui/button";

import { AuthCard, AuthLink, RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import { useAuthPaths, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * Sets a new password from the emailed link's `token`. A missing, used or expired token gets
 * a way to ask for a new link instead of a form that can only fail.
 */
export function ResetPassword({ className }: { className?: string }) {
  const { forgotPassword, resetPassword: text } = useLocalization();
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const check = useAuthValidators();
  const submitError = useSubmitError();
  const token = useSearchParam("token");
  const linkError = useSearchParam("error");
  const [expired, setExpired] = React.useState(false);

  const reset = useAuthMutation(
    (client, newPassword: string) => client.resetPassword({ newPassword, token: token ?? "" }),
    {
      invalidates: [],
      toastErrors: false,
      successMessage: text.success,
      onSuccess: () => navigate({ href: paths.link(paths.signIn) }),
    },
  );

  const form = useAuthForm({
    defaultValues: { password: "" },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ password: check.newPassword(value.password) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await reset.mutateAsync(value.password);
        } catch (error) {
          if (!isAuthError(error, "INVALID_TOKEN")) return submitError(error);
          setExpired(true);
        }
        return undefined;
      },
    },
  });

  const backToSignIn = (
    <AuthLink href={paths.link(paths.signIn)}>{forgotPassword.backToSignIn}</AuthLink>
  );

  if (!token || linkError || expired) {
    return (
      <AuthCard
        className={className}
        description={text.invalid}
        footer={backToSignIn}
        title={text.invalidTitle}
      >
        <RouterLink className={buttonVariants()} href={paths.link(paths.forgotPassword)}>
          {text.requestNew}
        </RouterLink>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      className={className}
      description={text.description}
      footer={backToSignIn}
      title={text.title}
    >
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField name="password">
            {(field) => (
              <field.PasswordField autoComplete="new-password" label={text.newPassword} />
            )}
          </form.AppField>
          <form.PasswordStrength name="password" />
          <form.FormError />
          <form.SubmitButton className="w-full">{text.submit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
    </AuthCard>
  );
}
