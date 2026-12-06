import { toast } from "@ui-sdk/react/toast";
import { MailIcon } from "lucide-react";
import * as React from "react";

import {
  AuthCard,
  AuthLink,
  AuthMethodLink,
  ResendButton,
} from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { OpenInboxButton } from "@/registry/ui-sdk/components/auth/open-inbox-button";
import type { MagicLinkClient } from "@/registry/ui-sdk/components/auth/magic-link/magic-link-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths, useRedirectTo } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";
import { useCooldown } from "@/registry/ui-sdk/lib/auth/use-cooldown";

const VIEW = "magic-link";
const RESEND_SECONDS = 60;

export const magicLinkText = {
  button: "Email me a sign-in link",
  title: "Sign in with email",
  description: "We'll email you a link that signs you in. No password needed.",
  submit: "Send link",
  sentTitle: "Check your email",
  sent: "We sent a sign-in link to {email}. It works once.",
  resend: "Send again",
  resendIn: "Send again in {seconds}s",
  usePassword: "Sign in with a password",
};

function MagicLinkButton() {
  const text = useLocalization("magicLink", magicLinkText);
  const paths = useAuthPaths();
  return (
    <AuthMethodLink
      href={paths.link(paths.view(VIEW))}
      method="magic-link"
      icon={<MailIcon aria-hidden="true" />}
    >
      {text.button}
    </AuthMethodLink>
  );
}

function MagicLinkView({ client, className }: { client: MagicLinkClient; className?: string }) {
  const { emailAndPassword, localization } = useAuth();
  const { common } = useLocalization();
  const text = useLocalization("magicLink", magicLinkText);
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const check = useAuthValidators();
  const submitError = useSubmitError();
  const cooldown = useCooldown(RESEND_SECONDS);
  const [sentTo, setSentTo] = React.useState<string>();

  const send = useAuthMutation(
    (_client, email: string) =>
      client.signIn.magicLink({
        email,
        callbackURL: absoluteURL(redirectTo),
        newUserCallbackURL: absoluteURL(redirectTo),
        errorCallbackURL: absoluteURL(paths.link(paths.signIn)),
      }),
    {
      invalidates: [],
      toastErrors: false,
      onSuccess: (_data, email) => {
        setSentTo(email);
        cooldown.start();
      },
    },
  );

  const form = useAuthForm({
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

  if (sentTo) {
    return (
      <AuthCard
        className={className}
        description={format(text.sent, { email: sentTo })}
        footer={footer}
        title={text.sentTitle}
      >
        <OpenInboxButton email={sentTo} />
        <ResendButton
          label={text.resend}
          labelIn={format(text.resendIn, { seconds: cooldown.remaining })}
          onClick={() =>
            send.mutate(sentTo, {
              onError: (error) => toast.error(errorMessage(error, localization)),
            })
          }
          pending={send.isPending}
          remaining={cooldown.remaining}
        />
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
 * Passwordless sign in by emailed link: a button under the sign-in form and a `magic-link`
 * view. Pass the client created with `magicLinkClient()`; create the plugin once, at module
 * scope, next to the client.
 */
export function magicLinkPlugin(client: MagicLinkClient) {
  return defineAuthPlugin({
    id: "magic-link",
    signInMethods: [MagicLinkButton],
    views: {
      [VIEW]: ({ className }) => <MagicLinkView className={className} client={client} />,
    },
  });
}
