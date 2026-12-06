import { useNavigate } from "@tanstack/react-router";
import { CircleAlertIcon } from "lucide-react";

import { Alert, AlertTitle } from "@/registry/ui-sdk/components/ui/alert";
import { FieldSeparator } from "@/registry/ui-sdk/components/ui/field";

import { AuthCard, AuthLink, AuthPrompt } from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { ProviderButtons } from "@/registry/ui-sdk/components/auth/provider-buttons";
import { rememberEmailToVerify } from "@/registry/ui-sdk/components/auth/verify-email";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import { useAuthPaths, useRedirectTo, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export function SignIn({ className }: { className?: string }) {
  const { emailAndPassword, plugins, socialProviders } = useAuth();
  const { common, errors, signIn: text } = useLocalization();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  const check = useAuthValidators();
  const submitError = useSubmitError();
  // better-auth sends a failed social sign-in back here with `?error=<code>`.
  const providerError = useSearchParam("error");

  const signIn = useAuthMutation(
    (client, value: { email: string; password: string; rememberMe: boolean }) =>
      client.signIn.email({
        email: value.email.trim(),
        password: value.password,
        rememberMe: emailAndPassword.rememberMe ? value.rememberMe : undefined,
      }),
    { toastErrors: false, onSuccess: () => navigate({ href: redirectTo }) },
  );

  const form = useAuthForm({
    defaultValues: { email: "", password: "", rememberMe: false },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ email: check.email(value.email), password: check.password(value.password) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await signIn.mutateAsync(value);
        } catch (error) {
          if (!isAuthError(error, "EMAIL_NOT_VERIFIED")) return submitError(error);
          rememberEmailToVerify(value.email.trim());
          await navigate({ href: paths.link(paths.verifyEmail) });
        }
        return undefined;
      },
    },
  });

  const methods = plugins.flatMap((plugin) =>
    (plugin.signInMethods ?? []).map((Method, index) => <Method key={`${plugin.id}:${index}`} />),
  );

  return (
    <AuthCard
      className={className}
      description={text.description}
      footer={
        emailAndPassword.enabled && (
          <AuthPrompt href={paths.link(paths.signUp)} link={text.signUp}>
            {text.noAccount}
          </AuthPrompt>
        )
      }
      title={text.title}
    >
      {providerError && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{errors[providerError.toUpperCase()] ?? text.providerFailed}</AlertTitle>
        </Alert>
      )}
      <ProviderButtons />
      {socialProviders.length > 0 && (emailAndPassword.enabled || methods.length > 0) && (
        <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
          {common.or}
        </FieldSeparator>
      )}
      {emailAndPassword.enabled && (
        <form.AppForm>
          <form.FormWrapper>
            <form.AppField name="email">
              {(field) => (
                <field.TextField
                  autoComplete="email"
                  label={common.email}
                  placeholder={common.emailPlaceholder}
                  type="email"
                />
              )}
            </form.AppField>
            <form.AppField name="password">
              {(field) => <field.PasswordField label={common.password} />}
            </form.AppField>
            {(emailAndPassword.rememberMe || emailAndPassword.forgotPassword) && (
              <div className="flex items-center justify-between gap-4">
                {emailAndPassword.rememberMe && (
                  <form.AppField name="rememberMe">
                    {(field) => (
                      <field.CheckboxField
                        classNames={{ base: "w-auto" }}
                        label={text.rememberMe}
                      />
                    )}
                  </form.AppField>
                )}
                {emailAndPassword.forgotPassword && (
                  <AuthLink
                    className="ms-auto text-sm whitespace-nowrap"
                    href={paths.link(paths.forgotPassword)}
                  >
                    {text.forgotPassword}
                  </AuthLink>
                )}
              </div>
            )}
            <form.FormError />
            <form.SubmitButton className="w-full">{text.submit}</form.SubmitButton>
          </form.FormWrapper>
        </form.AppForm>
      )}
      {methods.length > 0 && <div className="grid gap-2">{methods}</div>}
    </AuthCard>
  );
}
