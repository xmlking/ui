import { useNavigate } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";

import {
  AuthCard,
  AuthLink,
  AuthPrompt,
  ResendButton,
} from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type { EmailOTPClient } from "@/registry/ui-sdk/components/auth/email-otp/email-otp-client";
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
import { OpenInboxButton } from "@/registry/ui-sdk/components/auth/open-inbox-button";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import {
  rememberEmailToVerify,
  useEmailToVerify,
} from "@/registry/ui-sdk/components/auth/verify-email";
import { errorMessage } from "@/registry/ui-sdk/lib/auth/errors";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";
import { useCooldown } from "@/registry/ui-sdk/lib/auth/use-cooldown";

/** Asks for an email, then calls `onSend` with it; the first step of every code flow. */
function EmailStep({
  label,
  submit,
  onSend,
}: {
  label: string;
  submit: string;
  onSend: (email: string) => Promise<unknown>;
}) {
  const { common } = useLocalization();
  const check = useAuthValidators();
  const submitError = useSubmitError();
  const form = useOtpForm({
    defaultValues: { email: "" },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ email: check.email(value.email) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await onSend(value.email.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              autoComplete="email"
              label={label}
              placeholder={common.emailPlaceholder}
              type="email"
            />
          )}
        </form.AppField>
        <form.FormError />
        <form.SubmitButton className="w-full">{submit}</form.SubmitButton>
      </form.FormWrapper>
    </form.AppForm>
  );
}

/** "Send a new code", counting down from the code just sent. */
function ResendCode({ send }: { send: () => Promise<unknown> }) {
  const { localization } = useAuth();
  const text = useLocalization("emailOtp", emailOtpText);
  const cooldown = useCooldown(RESEND_SECONDS, true);
  const [pending, setPending] = React.useState(false);
  return (
    <ResendButton
      label={text.resend}
      labelIn={format(text.resendIn, { seconds: cooldown.remaining })}
      onClick={() => {
        setPending(true);
        send()
          .then(() => cooldown.start())
          .catch((error: unknown) => toast.error(errorMessage(error, localization)))
          .finally(() => setPending(false));
      }}
      pending={pending}
      remaining={cooldown.remaining}
    />
  );
}

function VerifyCode({ client, email }: { client: EmailOTPClient; email: string }) {
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  const session = useSession();
  const codeCheck = useCodeCheck();
  const submitError = useSubmitError(OTP_ERRORS);
  const verify = useAuthMutation(
    (_client, otp: string) => client.emailOtp.verifyEmail({ email, otp }),
    {
      toastErrors: false,
      // With `autoSignInAfterVerification` the server signed the user in, else they sign in.
      onSuccess: async () => {
        const signedIn = Boolean((await session.refetch()).data);
        toast.success(signedIn ? text.verified : text.verifiedSignIn);
        await navigate({ href: signedIn ? redirectTo : paths.link(paths.signIn) });
      },
    },
  );
  const send = useAuthMutation(
    () => client.emailOtp.sendVerificationOtp({ email, type: "email-verification" }),
    { invalidates: [] },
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
      <OpenInboxButton email={email} variant="outline" />
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField listeners={submitWhenComplete(() => void form.handleSubmit())} name="otp">
            {() => <CodeInput />}
          </form.AppField>
          <form.FormError />
          <form.SubmitButton className="w-full">{text.verifySubmit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
      <ResendCode send={() => send.mutateAsync()} />
    </>
  );
}

/**
 * Verifies the email with a code, in place of the verify-email view: for the server's
 * `overrideDefaultEmailVerification`, which emails codes instead of links.
 */
export function VerifyEmailOtp({
  client,
  className,
}: {
  client: EmailOTPClient;
  className?: string;
}) {
  const { common, verifyEmail } = useLocalization();
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  const remembered = useEmailToVerify();
  const [entered, setEntered] = React.useState<string>();
  const email = entered ?? remembered;
  const send = useAuthMutation(
    (_client, address: string) =>
      client.emailOtp.sendVerificationOtp({ email: address, type: "email-verification" }),
    {
      invalidates: [],
      toastErrors: false,
      onSuccess: (_data, address) => {
        rememberEmailToVerify(address);
        setEntered(address);
      },
    },
  );
  return (
    <AuthCard
      className={className}
      description={
        email ? format(text.codeSent, { length: CODE_LENGTH, email }) : text.verifyDescription
      }
      footer={
        <AuthPrompt href={paths.link(paths.signIn)} link={verifyEmail.signIn}>
          {verifyEmail.alreadyVerified}
        </AuthPrompt>
      }
      title={text.verifyTitle}
    >
      {email ? (
        <VerifyCode client={client} email={email} key={email} />
      ) : (
        <EmailStep
          label={common.email}
          onSend={(address) => send.mutateAsync(address)}
          submit={text.submit}
        />
      )}
    </AuthCard>
  );
}

function ResetStep({ client, email }: { client: EmailOTPClient; email: string }) {
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const check = useAuthValidators();
  const codeCheck = useCodeCheck();
  const submitError = useSubmitError({ ...OTP_ERRORS, PASSWORD_TOO_SHORT: "password" });
  const reset = useAuthMutation(
    (_client, value: { otp: string; password: string }) =>
      client.emailOtp.resetPassword({ email, ...value }),
    {
      invalidates: [],
      toastErrors: false,
      successMessage: text.reset,
      onSuccess: () => navigate({ href: paths.link(paths.signIn) }),
    },
  );
  const send = useAuthMutation(() => client.emailOtp.requestPasswordReset({ email }), {
    invalidates: [],
  });
  const form = useOtpForm({
    defaultValues: { otp: "", password: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ otp: codeCheck(value.otp), password: check.newPassword(value.password) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await reset.mutateAsync(value);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  return (
    <>
      <OpenInboxButton email={email} variant="outline" />
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField name="otp">{() => <CodeInput />}</form.AppField>
          <form.AppField name="password">
            {(field) => (
              <field.PasswordField autoComplete="new-password" label={text.newPassword} />
            )}
          </form.AppField>
          <form.PasswordStrength name="password" />
          <form.FormError />
          <form.SubmitButton className="w-full">{text.resetSubmit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
      <ResendCode send={() => send.mutateAsync()} />
    </>
  );
}

/**
 * Resets a forgotten password with a code, in place of the forgot-password view: the email,
 * then the code and the new password together. better-auth answers the same whether or not the
 * address has an account.
 */
export function ForgotPasswordOtp({
  client,
  className,
}: {
  client: EmailOTPClient;
  className?: string;
}) {
  const { common, forgotPassword } = useLocalization();
  const text = useLocalization("emailOtp", emailOtpText);
  const paths = useAuthPaths();
  const [email, setEmail] = React.useState<string>();
  const send = useAuthMutation(
    (_client, address: string) => client.emailOtp.requestPasswordReset({ email: address }),
    { invalidates: [], toastErrors: false, onSuccess: (_data, address) => setEmail(address) },
  );
  return (
    <AuthCard
      className={className}
      description={
        email ? format(text.resetCodeSent, { length: CODE_LENGTH, email }) : text.resetDescription
      }
      footer={<AuthLink href={paths.link(paths.signIn)}>{forgotPassword.backToSignIn}</AuthLink>}
      title={text.resetTitle}
    >
      {email ? (
        <>
          <ResetStep client={client} email={email} key={email} />
          <Button onClick={() => setEmail(undefined)} type="button" variant="link">
            {text.otherEmail}
          </Button>
        </>
      ) : (
        <EmailStep
          label={common.email}
          onSend={(address) => send.mutateAsync(address)}
          submit={text.submit}
        />
      )}
    </AuthCard>
  );
}

function ChangeCode({
  client,
  newEmail,
  onDone,
}: {
  client: EmailOTPClient;
  newEmail: string;
  onDone: () => void;
}) {
  const { common } = useLocalization();
  const text = useLocalization("emailOtp", emailOtpText);
  const codeCheck = useCodeCheck();
  const submitError = useSubmitError(OTP_ERRORS);
  const change = useAuthMutation(
    (_client, otp: string) => client.emailOtp.changeEmail({ newEmail, otp }),
    { toastErrors: false, successMessage: text.changed, onSuccess: onDone },
  );
  const send = useAuthMutation(() => client.emailOtp.requestEmailChange({ newEmail }), {
    invalidates: [],
  });
  const form = useOtpForm({
    defaultValues: { otp: "" },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ otp: codeCheck(value.otp) }),
      onSubmitAsync: async ({ value }) => {
        try {
          await change.mutateAsync(value.otp);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {format(text.changeCodeSent, { length: CODE_LENGTH, email: newEmail })}
      </p>
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField listeners={submitWhenComplete(() => void form.handleSubmit())} name="otp">
            {() => <CodeInput />}
          </form.AppField>
          <form.FormError />
          <div className="flex flex-wrap gap-2">
            <form.SubmitButton>{text.changeVerify}</form.SubmitButton>
            <ResendCode send={() => send.mutateAsync()} />
            <Button onClick={onDone} type="button" variant="ghost">
              {common.cancel}
            </Button>
          </div>
        </form.FormWrapper>
      </form.AppForm>
    </div>
  );
}

/**
 * Changes the sign-in email with a code sent to the new address, in place of the Email card.
 * The server's email OTP plugin needs `changeEmail: { enabled: true }`.
 */
export function ChangeEmailOtpCard({ client }: { client: EmailOTPClient }) {
  const { emailCard } = useLocalization();
  const text = useLocalization("emailOtp", emailOtpText);
  const check = useAuthValidators();
  const submitError = useSubmitError({ INVALID_EMAIL: "newEmail" });
  const email = useSession().data?.user.email ?? "";
  const [newEmail, setNewEmail] = React.useState<string>();

  const request = useAuthMutation(
    (_client, address: string) => client.emailOtp.requestEmailChange({ newEmail: address }),
    { invalidates: [], toastErrors: false, onSuccess: (_data, address) => setNewEmail(address) },
  );
  const form = useOtpForm({
    defaultValues: { newEmail: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({
          newEmail:
            check.email(value.newEmail) ??
            (value.newEmail.trim().toLowerCase() === email.toLowerCase()
              ? emailCard.sameEmail
              : undefined),
        }),
      onSubmitAsync: async ({ value }) => {
        try {
          await request.mutateAsync(value.newEmail.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  return (
    <SettingsCard
      action={
        !newEmail && (
          <form.AppForm>
            <form.SubmitButton>{text.changeSubmit}</form.SubmitButton>
          </form.AppForm>
        )
      }
      description={
        <>
          {text.changeDescription} <span className="font-medium text-foreground">{email}</span>
        </>
      }
      title={text.changeTitle}
    >
      {newEmail ? (
        <ChangeCode
          client={client}
          key={newEmail}
          newEmail={newEmail}
          onDone={() => {
            setNewEmail(undefined);
            form.reset();
          }}
        />
      ) : (
        <form.AppForm>
          <form.FormWrapper>
            <form.AppField name="newEmail">
              {(field) => (
                <field.TextField autoComplete="email" label={text.newEmail} type="email" />
              )}
            </form.AppField>
            <form.FormError />
          </form.FormWrapper>
        </form.AppForm>
      )}
    </SettingsCard>
  );
}
