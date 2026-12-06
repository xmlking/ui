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
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type { EmailOTPClient } from "@/registry/ui-sdk/components/auth/email-otp/email-otp-client";
import {
  ChangeEmailOtpCard,
  ForgotPasswordOtp,
  VerifyEmailOtp,
} from "@/registry/ui-sdk/components/auth/email-otp/email-otp-flows";
import {
  CODE_LENGTH,
  CodeInput,
  emailOtpText,
  OTP_ERRORS,
  RESEND_SECONDS,
  submitWhenComplete,
  useCodeCheck,
  useOtpForm,
} from "@/registry/ui-sdk/components/auth/email-otp/otp-form";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths, useFinishSignIn } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";
import { useCooldown } from "@/registry/ui-sdk/lib/auth/use-cooldown";

const VIEW = "email-otp";

function EmailOtpButton() {
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  return (
    <AuthMethodLink
      href={paths.link(paths.view(VIEW))}
      method="email-otp"
      icon={<KeyRoundIcon aria-hidden="true" />}
    >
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
  const submitError = useSubmitError(OTP_ERRORS);
  const codeCheck = useCodeCheck();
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
      onSubmit: ({ value }) => fieldErrors({ otp: codeCheck(value.otp) }),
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
          <form.AppField listeners={submitWhenComplete(() => void form.handleSubmit())} name="otp">
            {() => <CodeInput />}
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

export type EmailOtpOptions = {
  /** Verify the email with a code, for the server's `overrideDefaultEmailVerification`. */
  verifyEmail?: boolean;
  /** Reset a forgotten password with a code instead of a link. */
  forgotPassword?: boolean;
  /** Change the email with a code sent to the new address, for the server's `changeEmail`. */
  changeEmail?: boolean;
};

/**
 * Codes instead of links: passwordless sign in with a button under the sign-in form and an
 * `email-otp` view, and with `options`, email verification, password reset and email change
 * too. Pass the client created with `emailOTPClient()`.
 */
export function emailOtpPlugin(
  client: EmailOTPClient,
  { verifyEmail = false, forgotPassword = false, changeEmail = false }: EmailOtpOptions = {},
) {
  type View = React.ComponentType<{ className?: string }>;
  const views: Record<string, View> = {
    [VIEW]: ({ className }) => <EmailOtpView className={className} client={client} />,
  };
  if (verifyEmail) {
    views["verify-email"] = ({ className }) => (
      <VerifyEmailOtp className={className} client={client} />
    );
  }
  if (forgotPassword) {
    views["forgot-password"] = ({ className }) => (
      <ForgotPasswordOtp className={className} client={client} />
    );
  }
  return defineAuthPlugin({
    id: "email-otp",
    signInMethods: [EmailOtpButton],
    views,
    settings: changeEmail
      ? [
          {
            tab: "account" as const,
            replaces: "email" as const,
            component: () => <ChangeEmailOtpCard client={client} />,
          },
        ]
      : [],
  });
}

export { emailOtpText };
