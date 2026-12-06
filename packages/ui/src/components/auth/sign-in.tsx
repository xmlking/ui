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
import { useCaptcha } from "@/registry/ui-sdk/components/auth/captcha";
import { LastUsedBadge } from "@/registry/ui-sdk/components/auth/last-used-badge";
import { ProviderButtons } from "@/registry/ui-sdk/components/auth/provider-buttons";
import { rememberEmailToVerify } from "@/registry/ui-sdk/components/auth/verify-email";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import type { AuthFetchOptions, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuthPaths, useFinishSignIn, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/** What the first field of sign in takes, and how it signs in: email unless a plugin says. */
export type SignInIdentifier = {
  label: string;
  type?: "email" | "text";
  autoComplete?: string;
  placeholder?: string;
  validate: (value: string) => string | undefined;
  /** Its name for the "Last used" badge, like better-auth's `"email"`, or several. */
  method?: string | readonly string[];
  signIn: (input: {
    identifier: string;
    password: string;
    rememberMe?: boolean;
    /** Carries the captcha token, when there is one. */
    fetchOptions?: AuthFetchOptions;
  }) => Promise<AuthResult<unknown>>;
};

export function SignIn({
  className,
  identifier: custom,
}: {
  className?: string;
  /** Sign in with something other than an email, like a username. */
  identifier?: SignInIdentifier;
}) {
  const { client, emailAndPassword, plugins, socialProviders } = useAuth();
  const { common, errors, signIn: text } = useLocalization();
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const finishSignIn = useFinishSignIn();
  const check = useAuthValidators();
  const submitError = useSubmitError({ INVALID_EMAIL: "identifier" });
  const captcha = useCaptcha(() => form.setErrorMap({ onSubmit: undefined }));
  const identifier: SignInIdentifier = custom ?? {
    label: common.email,
    type: "email",
    autoComplete: "email",
    placeholder: common.emailPlaceholder,
    validate: check.email,
    signIn: ({ identifier: email, ...rest }) => client.signIn.email({ email, ...rest }),
  };
  // better-auth sends a failed social sign-in back here with `?error=<code>`.
  const providerError = useSearchParam("error");

  const signIn = useAuthMutation(
    (_client, value: { identifier: string; password: string; rememberMe: boolean }) =>
      identifier.signIn({
        identifier: value.identifier.trim(),
        password: value.password,
        rememberMe: emailAndPassword.rememberMe ? value.rememberMe : undefined,
        fetchOptions: captcha.fetchOptions(),
      }),
    { toastErrors: false, onSuccess: (data) => finishSignIn(data) },
  );

  const form = useAuthForm({
    defaultValues: { identifier: "", password: "", rememberMe: false },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          identifier: identifier.validate(value.identifier),
          password: check.password(value.password),
        }) ?? captcha.check(),
      onSubmitAsync: async ({ value }) => {
        try {
          await signIn.mutateAsync(value);
        } catch (error) {
          captcha.reset();
          if (!isAuthError(error, "EMAIL_NOT_VERIFIED")) return submitError(error);
          // Only an email can be resent to; a username sign in leaves the view to ask.
          if (value.identifier.includes("@")) rememberEmailToVerify(value.identifier.trim());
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
            <form.AppField name="identifier">
              {(field) => (
                <field.TextField
                  autoComplete={identifier.autoComplete}
                  label={identifier.label}
                  placeholder={identifier.placeholder}
                  type={identifier.type ?? "text"}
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
            {captcha.widget}
            <form.FormError />
            <form.SubmitButton className="relative w-full">
              {text.submit}
              <LastUsedBadge method={identifier.method ?? "email"} />
            </form.SubmitButton>
          </form.FormWrapper>
        </form.AppForm>
      )}
      {methods.length > 0 && <div className="grid gap-2">{methods}</div>}
    </AuthCard>
  );
}
