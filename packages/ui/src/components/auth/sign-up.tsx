import { useNavigate } from "@tanstack/react-router";

import { FieldSeparator } from "@/registry/ui-sdk/components/ui/field";

import { AuthCard, AuthPrompt } from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { ProviderButtons } from "@/registry/ui-sdk/components/auth/provider-buttons";
import { rememberEmailToVerify } from "@/registry/ui-sdk/components/auth/verify-email";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { absoluteURL, useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

type SignUpValues = { name: string; email: string; password: string };

export function SignUp({ className }: { className?: string }) {
  const { emailAndPassword, socialProviders } = useAuth();
  const { common, signUp: text } = useLocalization();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  const check = useAuthValidators();
  const submitError = useSubmitError();

  const signUp = useAuthMutation(
    (client, value: SignUpValues) =>
      client.signUp.email({
        name: value.name.trim(),
        email: value.email.trim(),
        password: value.password,
        // Where the verification link lands once it's opened.
        callbackURL: absoluteURL(redirectTo),
      }),
    {
      toastErrors: false,
      onSuccess: async (_data, value) => {
        if (!emailAndPassword.requireEmailVerification) {
          await navigate({ href: redirectTo });
          return;
        }
        rememberEmailToVerify(value.email.trim());
        await navigate({ href: paths.link(paths.verifyEmail) });
      },
    },
  );

  const form = useAuthForm({
    defaultValues: { name: "", email: "", password: "" } as SignUpValues,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          name: check.name(value.name),
          email: check.email(value.email),
          password: check.newPassword(value.password),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await signUp.mutateAsync(value);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  return (
    <AuthCard
      className={className}
      description={text.description}
      footer={
        <AuthPrompt href={paths.link(paths.signIn)} link={text.signIn}>
          {text.haveAccount}
        </AuthPrompt>
      }
      title={text.title}
    >
      <ProviderButtons />
      {socialProviders.length > 0 && (
        <FieldSeparator className="*:data-[slot=field-separator-content]:bg-card">
          {common.or}
        </FieldSeparator>
      )}
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField name="name">
            {(field) => <field.TextField autoComplete="name" label={common.name} />}
          </form.AppField>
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
            {(field) => <field.PasswordField autoComplete="new-password" label={common.password} />}
          </form.AppField>
          <form.FormError />
          <form.SubmitButton className="w-full">{text.submit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
    </AuthCard>
  );
}
