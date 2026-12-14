import { toast } from "@ui-sdk/react/toast";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { AuthCard, AuthLink } from "@/registry/ui-sdk/components/auth/auth-card";
import { useCaptcha } from "@/registry/ui-sdk/components/auth/captcha";
import { OpenInboxButton } from "@/registry/ui-sdk/components/auth/open-inbox-button";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";
import { useCooldown } from "@/registry/ui-sdk/lib/auth/use-cooldown";

const RESEND_SECONDS = 60;

/**
 * Emails a reset link, then says so in place. better-auth answers the same whether or not the
 * address has an account, so the message doesn't reveal which emails are registered.
 */
export function ForgotPassword({ className }: { className?: string }) {
  const { localization } = useAuth();
  const { common, forgotPassword: text } = useLocalization();
  const paths = useAuthPaths();
  const check = useAuthValidators();
  const submitError = useSubmitError();
  const cooldown = useCooldown(RESEND_SECONDS);
  const captcha = useCaptcha(clearSubmitError);
  const [sentTo, setSentTo] = React.useState<string>();

  const request = useAuthMutation(
    (client, email: string) =>
      client.requestPasswordReset({
        email,
        // better-auth adds `?token=…` (or `?error=INVALID_TOKEN`) to this.
        redirectTo: absoluteURL(paths.link(paths.resetPassword)),
        fetchOptions: captcha.fetchOptions(),
      }),
    {
      invalidates: [],
      toastErrors: false,
      onSuccess: (_data, email) => {
        setSentTo(email);
        cooldown.start();
      },
      // A token works once: the next send needs the check again.
      onSettled: () => captcha.reset(),
    },
  );

  const form = useAuthForm({
    defaultValues: { email: "" },
    validators: {
      onSubmit: ({ value }) => fieldErrors({ email: check.email(value.email) }) ?? captcha.check(),
      onSubmitAsync: async ({ value }) => {
        try {
          await request.mutateAsync(value.email.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  function clearSubmitError() {
    form.setErrorMap({ onSubmit: undefined });
  }

  const backToSignIn = <AuthLink href={paths.link(paths.signIn)}>{text.backToSignIn}</AuthLink>;

  if (sentTo) {
    return (
      <AuthCard
        className={className}
        description={format(text.sent, { email: sentTo })}
        footer={backToSignIn}
        title={text.sentTitle}
      >
        <OpenInboxButton email={sentTo} />
        {captcha.widget}
        <Button
          aria-busy={request.isPending || undefined}
          disabled={request.isPending || cooldown.remaining > 0}
          onClick={() => {
            const missing = captcha.check();
            if (missing) {
              toast.error(missing.form);
              return;
            }
            request.mutate(sentTo, {
              onError: (error) => toast.error(errorMessage(error, localization)),
            });
          }}
          type="button"
          variant="outline"
        >
          {request.isPending && <Spinner data-icon="inline-start" />}
          {cooldown.remaining > 0
            ? format(text.resendIn, { seconds: cooldown.remaining })
            : text.resend}
        </Button>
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
          {captcha.widget}
          <form.FormError />
          <form.SubmitButton className="w-full">{text.submit}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
    </AuthCard>
  );
}
