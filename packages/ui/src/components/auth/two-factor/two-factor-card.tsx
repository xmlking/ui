import { toast } from "@ui-sdk/react/toast";
import { CopyIcon } from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";

import { useSubmitError } from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { QRCode } from "@/registry/ui-sdk/components/auth/two-factor/qr-code";
import {
  twoFactorText,
  useTwoFactorForm,
} from "@/registry/ui-sdk/components/auth/two-factor/two-factor-form";
import type { TwoFactorClient } from "@/registry/ui-sdk/components/auth/two-factor/two-factor-client";
import type { AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

const CODE_LENGTH = 6;

type Step =
  | { step: "idle" }
  | { step: "confirm"; action: "enable" | "disable" | "codes" }
  | { step: "scan"; totpURI: string; backupCodes: string[] }
  | { step: "codes"; backupCodes: string[] };

function PasswordStep({
  client,
  action,
  onDone,
  onCancel,
}: {
  client: TwoFactorClient;
  action: "enable" | "disable" | "codes";
  onDone: (next: Step) => void;
  onCancel: () => void;
}) {
  const text = useLocalization("twoFactor", twoFactorText);
  const submitError = useSubmitError({ INVALID_PASSWORD: "password" });
  const run = useAuthMutation(
    async (_client, password: string): Promise<AuthResult<Step>> => {
      if (action === "disable") {
        const result = await client.twoFactor.disable({ password });
        return result.error ? result : { data: { step: "idle" }, error: null };
      }
      if (action === "codes") {
        const result = await client.twoFactor.generateBackupCodes({ password });
        return result.error
          ? result
          : { data: { step: "codes", backupCodes: result.data.backupCodes }, error: null };
      }
      const result = await client.twoFactor.enable({ password });
      if (result.error) return result;
      // A server that only emails codes is on as soon as this succeeds.
      return {
        data:
          result.data.method === "totp"
            ? { step: "scan", totpURI: result.data.totpURI, backupCodes: result.data.backupCodes }
            : { step: "idle" },
        error: null,
      };
    },
    {
      toastErrors: false,
      onSuccess: (next) => {
        if (action === "disable") toast.success(text.disabled);
        if (action === "enable" && next.step === "idle") toast.success(text.enabled);
        onDone(next);
      },
    },
  );

  const form = useTwoFactorForm({
    defaultValues: { password: "" },
    validators: {
      onSubmit: ({ value }) =>
        value.password ? undefined : { fields: { password: text.passwordDescription } },
      onSubmitAsync: async ({ value }) => {
        try {
          await run.mutateAsync(value.password);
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
        <form.AppField name="password">
          {(field) => (
            <field.PasswordField description={text.passwordDescription} label={text.password} />
          )}
        </form.AppField>
        <form.FormError />
        <div className="flex justify-end gap-2">
          <Button onClick={onCancel} type="button" variant="ghost">
            {text.cancel}
          </Button>
          <form.SubmitButton variant={action === "disable" ? "destructive" : "default"}>
            {action === "disable" ? text.disable : text.continue}
          </form.SubmitButton>
        </div>
      </form.FormWrapper>
    </form.AppForm>
  );
}

function ScanStep({
  client,
  totpURI,
  onVerified,
  onCancel,
}: {
  client: TwoFactorClient;
  totpURI: string;
  onVerified: () => void;
  onCancel: () => void;
}) {
  const text = useLocalization("twoFactor", twoFactorText);
  const submitError = useSubmitError({ INVALID_CODE: "code" });
  const secret = new URL(totpURI).searchParams.get("secret") ?? "";
  const verify = useAuthMutation((_client, code: string) => client.twoFactor.verifyTotp({ code }), {
    toastErrors: false,
    successMessage: text.enabled,
    onSuccess: onVerified,
  });
  const form = useTwoFactorForm({
    defaultValues: { code: "" },
    validators: {
      onSubmit: ({ value }) =>
        value.code.length === CODE_LENGTH ? undefined : { fields: { code: text.codeRequired } },
      onSubmitAsync: async ({ value }) => {
        try {
          await verify.mutateAsync(value.code);
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">{text.scan}</p>
      <QRCode className="size-44 self-center" label={text.qrLabel} value={totpURI} />
      <p className="text-center font-mono text-xs break-all text-muted-foreground">
        {format(text.secret, { secret })}
      </p>
      <form.AppForm>
        <form.FormWrapper>
          <form.AppField name="code">
            {(field) => (
              <field.OTPField
                autoComplete="one-time-code"
                label={text.code}
                maxLength={CODE_LENGTH}
              />
            )}
          </form.AppField>
          <form.FormError />
          <div className="flex justify-end gap-2">
            <Button onClick={onCancel} type="button" variant="ghost">
              {text.cancel}
            </Button>
            <form.SubmitButton>{text.verify}</form.SubmitButton>
          </div>
        </form.FormWrapper>
      </form.AppForm>
    </div>
  );
}

function BackupCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const text = useLocalization("twoFactor", twoFactorText);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="font-medium">{text.backupCodesTitle}</p>
        <p className="text-sm text-muted-foreground">{text.backupCodesDescription}</p>
      </div>
      <ul
        aria-label={text.backupCodesTitle}
        className="grid grid-cols-2 gap-2 rounded-md bg-muted p-3 font-mono text-sm"
      >
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="flex justify-end gap-2">
        <Button
          onClick={async () => {
            await navigator.clipboard.writeText(codes.join("\n"));
            toast.success(text.copied);
          }}
          type="button"
          variant="outline"
        >
          <CopyIcon data-icon="inline-start" />
          {text.copy}
        </Button>
        <Button onClick={onDone} type="button">
          {text.done}
        </Button>
      </div>
    </div>
  );
}

/** Turns two-factor on, with an authenticator app and backup codes, and off again. */
export function TwoFactorCard({ client }: { client: TwoFactorClient }) {
  const text = useLocalization("twoFactor", twoFactorText);
  const user = useSession().data?.user;
  const enabled = Boolean(user && "twoFactorEnabled" in user && user.twoFactorEnabled);
  const [state, setState] = React.useState<Step>({ step: "idle" });
  const idle = () => setState({ step: "idle" });

  return (
    <SettingsCard
      action={
        state.step === "idle" &&
        (enabled ? (
          <>
            <Button
              onClick={() => setState({ step: "confirm", action: "codes" })}
              variant="outline"
            >
              {text.newCodes}
            </Button>
            <Button
              onClick={() => setState({ step: "confirm", action: "disable" })}
              variant="outline"
            >
              {text.disable}
            </Button>
          </>
        ) : (
          <Button onClick={() => setState({ step: "confirm", action: "enable" })}>
            {text.enable}
          </Button>
        ))
      }
      description={text.cardDescription}
      title={
        <span className="flex items-center gap-2">
          {text.title}
          <Badge variant={enabled ? "default" : "secondary"}>{enabled ? text.on : text.off}</Badge>
        </span>
      }
    >
      {state.step === "confirm" && (
        <PasswordStep action={state.action} client={client} onCancel={idle} onDone={setState} />
      )}
      {state.step === "scan" && (
        <ScanStep
          client={client}
          onCancel={idle}
          onVerified={() => setState({ step: "codes", backupCodes: state.backupCodes })}
          totpURI={state.totpURI}
        />
      )}
      {state.step === "codes" && <BackupCodes codes={state.backupCodes} onDone={idle} />}
    </SettingsCard>
  );
}
