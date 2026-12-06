import { useNavigate } from "@tanstack/react-router";

import { FieldSeparator } from "@/registry/ui-sdk/components/ui/field";

import {
  AdditionalField,
  useAdditionalFieldCheck,
} from "@/registry/ui-sdk/components/auth/additional-field";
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
import {
  type AuthField,
  type AuthFieldValue,
  emptyFieldValue,
  fromFieldValue,
} from "@/registry/ui-sdk/lib/auth/fields";
import { absoluteURL, useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * A field added to sign up, like a username or one of the server's `additionalFields`: text
 * by default, or a `number`, `boolean` or `select`.
 */
export type SignUpField = AuthField;

export type SignUpInput = {
  name: string;
  email: string;
  password: string;
  callbackURL: string;
  [field: string]: AuthFieldValue;
};

type SignUpValues = Record<string, AuthFieldValue>;

export function SignUp({
  className,
  fields = [],
  signUp: custom,
}: {
  className?: string;
  /** Extra fields, between the email and the password, before `<AuthProvider additionalFields>`. */
  fields?: SignUpField[];
  /** Signs up with the extra fields, through a plugin's client. */
  signUp?: (input: SignUpInput) => Promise<AuthResult<unknown>>;
}) {
  const { additionalFields, emailAndPassword, socialProviders } = useAuth();
  const { common, signUp: text } = useLocalization();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  const check = useAuthValidators();
  const checkField = useAdditionalFieldCheck();
  const extras = [
    ...fields,
    ...additionalFields.filter((field) => !fields.some((own) => own.name === field.name)),
  ].filter((field) => field.signUp !== false);
  const submitError = useSubmitError(
    Object.fromEntries(
      extras.flatMap((field) => (field.errorCodes ?? []).map((code) => [code, field.name])),
    ),
  );
  const asText = (value: AuthFieldValue) => (typeof value === "string" ? value : "");

  const signUp = useAuthMutation(
    (client, value: SignUpValues) => {
      const input: SignUpInput = {
        ...Object.fromEntries(
          extras.map((field) => [field.name, fromFieldValue(field, value[field.name])]),
        ),
        name: asText(value.name).trim(),
        email: asText(value.email).trim(),
        password: asText(value.password),
        // Where the verification link lands once it's opened.
        callbackURL: absoluteURL(paths.callbackTo(redirectTo)),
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
        rememberEmailToVerify(asText(value.email).trim());
        await navigate({ href: paths.link(paths.verifyEmail) });
      },
    },
  );

  const form = useAuthForm({
    defaultValues: {
      name: "",
      email: "",
      ...Object.fromEntries(extras.map((field) => [field.name, emptyFieldValue(field)])),
      password: "",
    } as SignUpValues,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          name: check.name(asText(value.name)),
          email: check.email(asText(value.email)),
          ...Object.fromEntries(
            extras.map((field) => [field.name, checkField(field, value[field.name])]),
          ),
          password: check.newPassword(asText(value.password)),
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
          {extras.map((extra) => (
            <form.AppField
              key={extra.name}
              name={extra.name}
              validators={{
                onChangeAsyncDebounceMs: 400,
                onChangeAsync: async ({ value }) =>
                  (extra.type === undefined || extra.type === "string") &&
                  typeof value === "string" &&
                  value &&
                  !extra.validate?.(value)
                    ? extra.validateAsync?.(value)
                    : undefined,
              }}
            >
              {() => <AdditionalField field={extra} />}
            </form.AppField>
          ))}
          <form.AppField name="password">
            {(field) => <field.PasswordField autoComplete="new-password" label={common.password} />}
          </form.AppField>
          <form.PasswordStrength name="password" />
          <form.FormError />
          <form.SubmitButton className="w-full">{text.submit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
    </AuthCard>
  );
}
