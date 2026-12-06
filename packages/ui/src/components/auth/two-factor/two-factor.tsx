import { useNavigate } from "@tanstack/react-router";
import * as React from "react";

import { AuthCard, AuthLink } from "@/registry/ui-sdk/components/auth/auth-card";
import { useSubmitError } from "@/registry/ui-sdk/components/auth/auth-form";
import { TwoFactorCard } from "@/registry/ui-sdk/components/auth/two-factor/two-factor-card";
import {
  twoFactorText,
  useTwoFactorForm,
} from "@/registry/ui-sdk/components/auth/two-factor/two-factor-form";
import {
  isTwoFactorRedirect,
  type TwoFactorClient,
} from "@/registry/ui-sdk/components/auth/two-factor/two-factor-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useAuthPaths, useRedirectTo, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

const VIEW = "two-factor";
const CODE_LENGTH = 6;

type Method = "totp" | "otp" | "backup";

function TwoFactorView({ client, className }: { client: TwoFactorClient; className?: string }) {
  const text = useLocalization("twoFactor", twoFactorText);
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  // Sign in passes the methods the user has, like `totp,otp`.
  const methods = (useSearchParam("methods") ?? "totp").split(",");
  const [method, setMethod] = React.useState<Method>(methods.includes("totp") ? "totp" : "otp");
  const submitError = useSubmitError({ INVALID_CODE: "code", INVALID_OTP: "code" });

  const sendOtp = useAuthMutation(() => client.twoFactor.sendOtp(), {
    invalidates: [],
    successMessage: text.otpSent,
  });
  const verify = useAuthMutation(
    (_client, value: { code: string; trustDevice: boolean }) =>
      method === "totp"
        ? client.twoFactor.verifyTotp(value)
        : method === "otp"
          ? client.twoFactor.verifyOtp(value)
          : client.twoFactor.verifyBackupCode(value),
    { toastErrors: false, onSuccess: () => navigate({ href: redirectTo }) },
  );

  const form = useTwoFactorForm({
    defaultValues: { code: "", trustDevice: false },
    validators: {
      onSubmit: ({ value }) => {
        const missing =
          method === "backup"
            ? !value.code.trim() && text.backupCodeRequired
            : value.code.length !== CODE_LENGTH && text.codeRequired;
        return missing ? { fields: { code: missing } } : undefined;
      },
      onSubmitAsync: async ({ value }) => {
        try {
          await verify.mutateAsync({ code: value.code.trim(), trustDevice: value.trustDevice });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  const switchTo = (next: Method) => {
    form.reset();
    setMethod(next);
    if (next === "otp") sendOtp.mutate();
  };
  const labels: Record<Method, string> = {
    totp: text.useTotp,
    otp: text.useOtp,
    backup: text.useBackup,
  };
  const others = (["totp", "otp", "backup"] as const).filter(
    (other) => other !== method && (other === "backup" || methods.includes(other)),
  );

  return (
    <AuthCard
      className={className}
      description={
        method === "totp"
          ? text.totpDescription
          : method === "otp"
            ? text.otpDescription
            : text.backupDescription
      }
      footer={<AuthLink href={paths.link(paths.signIn)}>{text.backToSignIn}</AuthLink>}
      title={text.title}
    >
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField
            listeners={{
              onChange: ({ value }) => {
                if (method !== "backup" && value.length === CODE_LENGTH) void form.handleSubmit();
              },
            }}
            name="code"
          >
            {(field) =>
              method === "backup" ? (
                <field.TextField autoComplete="off" label={text.backupCode} />
              ) : (
                <field.OTPField
                  autoComplete="one-time-code"
                  classNames={{ label: "sr-only" }}
                  label={text.code}
                  maxLength={CODE_LENGTH}
                />
              )
            }
          </form.AppField>
          <form.AppField name="trustDevice">
            {(field) => <field.CheckboxField label={text.trustDevice} />}
          </form.AppField>
          <form.FormError />
          <form.SubmitButton className="w-full">{text.verify}</form.SubmitButton>
        </form.FormWrapper>
      </form.AppForm>
      <div className="flex flex-col items-center gap-2">
        {others.map((other) => (
          <button
            className="text-sm text-muted-foreground underline-offset-4 hover:underline"
            key={other}
            onClick={() => switchTo(other)}
            type="button"
          >
            {labels[other]}
          </button>
        ))}
      </div>
    </AuthCard>
  );
}

/**
 * Two-factor authentication: after a password sign in, a `two-factor` view asks for a code
 * from an authenticator app, an emailed code or a backup code; a card on the security tab
 * turns it on and off. Pass the client created with `twoFactorClient()`, without its
 * `onTwoFactorRedirect`: the plugin does the redirect.
 */
export function twoFactorPlugin(client: TwoFactorClient) {
  return defineAuthPlugin({
    id: "two-factor",
    afterSignIn: (data) =>
      isTwoFactorRedirect(data)
        ? `${VIEW}?${new URLSearchParams({ methods: (data.twoFactorMethods ?? ["totp"]).join(",") })}`
        : undefined,
    views: {
      [VIEW]: ({ className }) => <TwoFactorView className={className} client={client} />,
    },
    settings: [{ tab: "security", component: () => <TwoFactorCard client={client} /> }],
  });
}
