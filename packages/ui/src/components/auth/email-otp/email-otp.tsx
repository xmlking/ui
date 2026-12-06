import { createFormHook } from "@tanstack/react-form";
import { KeyRoundIcon } from "lucide-react";
import * as React from "react";

import {
  AuthCard,
  AuthLink,
  AuthMethodLink,
  ResendButton,
} from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  FormError,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type { EmailOTPClient } from "@/registry/ui-sdk/components/auth/email-otp/email-otp-client";
import { fieldContext, formContext } from "@/registry/ui-sdk/components/form/context";
import { FormWrapper } from "@/registry/ui-sdk/components/form/form-wrapper";
import { OTPField } from "@/registry/ui-sdk/components/form/otp-field";
import { SubmitButton } from "@/registry/ui-sdk/components/form/submit-button";
import { TextField } from "@/registry/ui-sdk/components/form/text-field";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths, useFinishSignIn } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";
import { useCooldown } from "@/registry/ui-sdk/lib/auth/use-cooldown";

const VIEW = "email-otp";
const RESEND_SECONDS = 60;
const CODE_LENGTH = 6;

export const emailOtpText = {
  button: "Email me a code",
  title: "Sign in with a code",
  description: "We'll email you a one-time code. No password needed.",
  submit: "Send code",
  codeTitle: "Enter your code",
  codeSent: "We sent a {length}-digit code to {email}.",
  code: "Code",
  codeRequired: "Enter the {length}-digit code.",
  verify: "Sign in",
  resend: "Send a new code",
  resendIn: "Send a new code in {seconds}s",
  otherEmail: "Use another email",
  usePassword: "Sign in with a password",
};

const { useAppForm: useOtpForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { OTPField, TextField },
  formComponents: { FormError, FormWrapper, SubmitButton },
});

function EmailOtpButton() {
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  return (
    <AuthMethodLink href={paths.link(paths.view(VIEW))} icon={<KeyRoundIcon aria-hidden="true" />}>
      {text.button}
    </AuthMethodLink>
  );
}

function CodeStep({
  client,
  email,
  onChangeEmail,
}: {
  client: EmailOTPClient;
  email: string;
  onChangeEmail: () => void;
}) {
  const text = useLocalization("emailOtp", emailOtpText);
  const finishSignIn = useFinishSignIn();
  const submitError = useSubmitError({
    INVALID_OTP: "otp",
    OTP_EXPIRED: "otp",
    TOO_MANY_ATTEMPTS: "otp",
  });
  const cooldown = useCooldown(RESEND_SECONDS, true);

  const verify = useAuthMutation((_client, otp: string) => client.signIn.emailOtp({ email, otp }), {
    toastErrors: false,
    onSuccess: (data) => finishSignIn(data),
  });
  const resend = useAuthMutation(
    () => client.emailOtp.sendVerificationOtp({ email, type: "sign-in" }),
    { invalidates: [], onSuccess: () => cooldown.start() },
  );

  const form = useOtpForm({
    defaultValues: { otp: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          otp:
            value.otp.length === CODE_LENGTH
              ? undefined
              : format(text.codeRequired, { length: CODE_LENGTH }),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await verify.mutateAsync(value.otp);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  return (
    <>
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField
            listeners={{
              // A full code submits itself.
              onChange: ({ value }) => {
                if (value.length === CODE_LENGTH) void form.handleSubmit();
              },
            }}
            name="otp"
          >
            {(field) => (
              <field.OTPField
                autoComplete="one-time-code"
                classNames={{ label: "sr-only" }}
                label={text.code}
                maxLength={CODE_LENGTH}
              />
            )}
          </form.AppField>
          <form.FormError />
          <form.SubmitButton className="w-full">{text.verify}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
      <ResendButton
        label={text.resend}
        labelIn={format(text.resendIn, { seconds: cooldown.remaining })}
        onClick={() => resend.mutate()}
        pending={resend.isPending}
        remaining={cooldown.remaining}
      />
      <button
        className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        onClick={onChangeEmail}
        type="button"
      >
        {text.otherEmail}
      </button>
    </>
  );
}

function EmailOtpView({ client, className }: { client: EmailOTPClient; className?: string }) {
  const { emailAndPassword } = useAuth();
  const { common } = useLocalization();
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  const check = useAuthValidators();
  const submitError = useSubmitError();
  const [email, setEmail] = React.useState<string>();

  const send = useAuthMutation(
    (_client, address: string) =>
      client.emailOtp.sendVerificationOtp({ email: address, type: "sign-in" }),
    { invalidates: [], toastErrors: false, onSuccess: (_data, address) => setEmail(address) },
  );

  const form = useOtpForm({
    defaultValues: { email: "" },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ email: check.email(value.email) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await send.mutateAsync(value.email.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  const footer = emailAndPassword.enabled && (
    <AuthLink href={paths.link(paths.signIn)}>{text.usePassword}</AuthLink>
  );

  if (email) {
    return (
      <AuthCard
        className={className}
        description={format(text.codeSent, { length: CODE_LENGTH, email })}
        footer={footer}
        title={text.codeTitle}
      >
        <CodeStep client={client} email={email} onChangeEmail={() => setEmail(undefined)} />
      </AuthCard>
    );
  }

  return (
    <AuthCard
      className={className}
      description={text.description}
      footer={footer}
      title={text.title}
    >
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
          <form.FormError />
          <form.SubmitButton className="w-full">{text.submit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
    </AuthCard>
  );
}

/**
 * Passwordless sign in by emailed code: a button under the sign-in form and an `email-otp`
 * view that asks for the email, then the code. Pass the client created with `emailOTPClient()`.
 */
export function emailOtpPlugin(client: EmailOTPClient) {
  return defineAuthPlugin({
    id: "email-otp",
    signInMethods: [EmailOtpButton],
    views: {
      [VIEW]: ({ className }) => <EmailOtpView className={className} client={client} />,
    },
  });
}
