import { useNavigate } from "@tanstack/react-router";
import type * as React from "react";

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
import type { AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import { absoluteURL, useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/** A text field added to sign up, like a username or one of the server's `additionalFields`. */
export type SignUpField = {
  name: string;
  label: string;
  autoComplete?: string;
  description?: React.ReactNode;
  validate?: (value: string) => string | undefined;
  /** Checked as the user types, after `validate` passes, like whether a username is free. */
  validateAsync?: (value: string) => Promise<string | undefined>;
  /** Server error codes that belong on this field, like `USERNAME_IS_ALREADY_TAKEN`. */
  errorCodes?: string[];
};

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  callbackURL: string;
  [field: string]: string;
};

export function SignUp({
  className,
  fields = [],
  signUp: custom,
}: {
  className?: string;
  /** Extra fields, between the email and the password. */
  fields?: SignUpField[];
  /** Signs up with the extra fields, through a plugin's client. */
  signUp?: (input: SignUpInput) => Promise<AuthResult<unknown>>;
}) {
  const { emailAndPassword, socialProviders } = useAuth();
  const { common, signUp: text } = useLocalization();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  const check = useAuthValidators();
  const submitError = useSubmitError(
    Object.fromEntries(
      fields.flatMap((field) => (field.errorCodes ?? []).map((code) => [code, field.name])),
    ),
  );

  const signUp = useAuthMutation(
    (client, value: Record<string, string>) => {
      const input: SignUpInput = {
        ...Object.fromEntries(fields.map((field) => [field.name, value[field.name]?.trim() ?? ""])),
        name: value.name?.trim() ?? "",
        email: value.email?.trim() ?? "",
        password: value.password ?? "",
        // Where the verification link lands once it's opened.
        callbackURL: absoluteURL(redirectTo),
      };
      return custom ? custom(input) : client.signUp.email(input);
    },
    {
      toastErrors: false,
      onSuccess: async (_data, value) => {
        if (!emailAndPassword.requireEmailVerification) {
          await navigate({ href: redirectTo });
          return;
        }
        rememberEmailToVerify(value.email?.trim() ?? "");
        await navigate({ href: paths.link(paths.verifyEmail) });
      },
    },
  );

  const form = useAuthForm({
    defaultValues: {
      name: "",
      email: "",
      ...Object.fromEntries(fields.map((field) => [field.name, ""])),
      password: "",
    } as Record<string, string>,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          name: check.name(value.name ?? ""),
          email: check.email(value.email ?? ""),
          ...Object.fromEntries(
            fields.map((field) => [field.name, field.validate?.(value[field.name] ?? "")]),
          ),
          password: check.newPassword(value.password ?? ""),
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
          {fields.map((extra) => (
            <form.AppField
              key={extra.name}
              name={extra.name}
              validators={{
                onChangeAsyncDebounceMs: 400,
                onChangeAsync: async ({ value }) =>
                  value && !extra.validate?.(value) ? extra.validateAsync?.(value) : undefined,
              }}
            >
              {(field) => (
                <field.TextField
                  autoComplete={extra.autoComplete}
                  description={extra.description}
                  label={extra.label}
                />
              )}
            </form.AppField>
          ))}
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
