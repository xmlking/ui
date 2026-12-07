import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { CircleCheckIcon, CircleXIcon, MonitorSmartphoneIcon } from "lucide-react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import { AuthCard, RouterRedirect } from "@/registry/ui-sdk/components/auth/auth-card";
import { fieldErrors, useAuthForm } from "@/registry/ui-sdk/components/auth/auth-form";
import type { DeviceAuthorizationClient } from "@/registry/ui-sdk/components/auth/device-authorization/device-authorization-client";
import type { AuthErrorShape, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { authKeys, useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const deviceText = {
  title: "Connect a device",
  description: "Enter the code shown on your TV, app or terminal.",
  code: "Code",
  codePlaceholder: "ABCD-EFGH",
  codeRequired: "Enter the code from your device.",
  continue: "Continue",
  confirmTitle: "Connect this device?",
  confirmDescription: "Only approve it if you started signing in on a device just now.",
  client: "App: {client}",
  scope: "Access: {scope}",
  approve: "Approve",
  deny: "Deny",
  approvedTitle: "Device connected",
  approvedDescription: "You can go back to your device now.",
  deniedTitle: "Request denied",
  deniedDescription: "The device wasn't signed in. You can close this page.",
  tryAgain: "Use another code",
};

export const DEVICE_VIEW = "device";

// The plugin's OAuth-style errors carry a description, not a code; these name them, so their
// text comes from the `errors` localization like any other.
const CODES: Record<string, string> = {
  "Invalid user code": "INVALID_USER_CODE",
  "User code has expired": "EXPIRED_USER_CODE",
  "Device code already processed": "DEVICE_CODE_ALREADY_PROCESSED",
  "Access denied": "DEVICE_ACCESS_DENIED",
};

async function withCode<T>(result: Promise<AuthResult<T>>): Promise<AuthResult<T>> {
  const answer = await result;
  if (!answer.error || answer.error.code) return answer;
  const { error_description: description } = answer.error as AuthErrorShape & {
    error_description?: string;
  };
  const code = Object.entries(CODES).find(([text]) => description?.startsWith(text))?.[1];
  return {
    data: null,
    error: { ...answer.error, code, message: description ?? answer.error.message },
  };
}

const display = (code: string) => {
  const plain = code.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return plain.length === 8 ? `${plain.slice(0, 4)}-${plain.slice(4)}` : plain;
};

function CodeForm({ error }: { error?: string }) {
  const text = useLocalization("device", deviceText);
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const form = useAuthForm({
    defaultValues: { userCode: "" },
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ userCode: value.userCode.trim() ? undefined : text.codeRequired }),
    },
    onSubmit: ({ value }) =>
      navigate({
        href: `${paths.view(DEVICE_VIEW)}?${new URLSearchParams({ user_code: display(value.userCode) })}`,
      }),
  });
  return (
    <form.AppForm>
      <form.FormWrapper>
        <div className="flex flex-col gap-4">
          {error && (
            <p className="flex items-center gap-2 text-sm text-destructive" role="alert">
              <CircleXIcon aria-hidden="true" className="size-4 shrink-0" />
              {error}
            </p>
          )}
          <form.AppField name="userCode">
            {(field) => (
              <field.TextField
                autoCapitalize="characters"
                autoComplete="one-time-code"
                autoFocus
                className="font-mono tracking-widest uppercase"
                label={text.code}
                placeholder={text.codePlaceholder}
                spellCheck={false}
              />
            )}
          </form.AppField>
          <form.SubmitButton className="w-full">{text.continue}</form.SubmitButton>
        </div>
      </form.FormWrapper>
    </form.AppForm>
  );
}

function Done({ approved, className }: { approved: boolean; className?: string }) {
  const text = useLocalization("device", deviceText);
  return (
    <AuthCard
      className={className}
      description={approved ? text.approvedDescription : text.deniedDescription}
      title={
        <span className="flex items-center gap-2">
          {approved ? (
            <CircleCheckIcon aria-hidden="true" className="size-5 shrink-0 text-primary" />
          ) : (
            <CircleXIcon aria-hidden="true" className="size-5 shrink-0 text-destructive" />
          )}
          {approved ? text.approvedTitle : text.deniedTitle}
        </span>
      }
    />
  );
}

function Review({
  client,
  userCode,
  className,
}: {
  client: DeviceAuthorizationClient;
  userCode: string;
  className?: string;
}) {
  const text = useLocalization("device", deviceText);
  const { localization } = useAuth();
  // Looking the code up claims it for this user, which approving it needs.
  const request = useQuery({
    queryKey: [...authKeys.all, "device", userCode],
    queryFn: () => unwrap(withCode(client.device({ query: { user_code: userCode } }))),
    retry: false,
    staleTime: Infinity,
  });
  const answer = useAuthMutation(
    (_client, approve: boolean) =>
      withCode(approve ? client.device.approve({ userCode }) : client.device.deny({ userCode })),
    { invalidates: [[...authKeys.all, "device", userCode]] },
  );

  if (request.isPending) return <Skeleton className="h-56 w-full max-w-sm" />;
  if (request.error || !request.data) {
    return (
      <AuthCard className={className} description={text.description} title={text.title}>
        <CodeForm error={errorMessage(request.error, localization)} />
      </AuthCard>
    );
  }
  if (request.data.status !== "pending") {
    return <Done approved={request.data.status === "approved"} className={className} />;
  }
  const { client_id: clientId, scope } = request.data;
  return (
    <AuthCard className={className} description={text.confirmDescription} title={text.confirmTitle}>
      <div className="flex flex-col items-center gap-2 py-2">
        <MonitorSmartphoneIcon aria-hidden="true" className="size-10 text-muted-foreground" />
        <code className="font-mono text-2xl font-semibold tracking-widest">
          {display(userCode)}
        </code>
        {clientId && (
          <span className="text-sm text-muted-foreground">
            {format(text.client, { client: clientId })}
          </span>
        )}
        {scope && (
          <span className="text-sm text-muted-foreground">{format(text.scope, { scope })}</span>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button disabled={answer.isPending} onClick={() => answer.mutate(false)} variant="outline">
          {text.deny}
        </Button>
        <Button
          aria-busy={answer.isPending || undefined}
          disabled={answer.isPending}
          onClick={() => answer.mutate(true)}
        >
          {answer.isPending && <Spinner data-icon="inline-start" />}
          {text.approve}
        </Button>
      </div>
    </AuthCard>
  );
}

/**
 * Where a TV or a CLI sends its user, with or without `?user_code=`: sign in first, enter the
 * code if it wasn't in the link, then approve or deny the device.
 */
export function DeviceAuthorization({
  client,
  className,
}: {
  client: DeviceAuthorizationClient;
  className?: string;
}) {
  const text = useLocalization("device", deviceText);
  const paths = useAuthPaths();
  const session = useSession();
  const userCode = useSearchParam("user_code");
  if (session.isPending) return <Skeleton className="h-56 w-full max-w-sm" />;
  if (!session.data) {
    const here = `${paths.view(DEVICE_VIEW)}${userCode ? `?${new URLSearchParams({ user_code: userCode })}` : ""}`;
    return <RouterRedirect href={`${paths.signIn}?${new URLSearchParams({ redirect: here })}`} />;
  }
  if (!userCode) {
    return (
      <AuthCard className={className} description={text.description} title={text.title}>
        <CodeForm />
      </AuthCard>
    );
  }
  return <Review className={className} client={client} key={userCode} userCode={userCode} />;
}

/**
 * Device authorization, for better-auth's device authorization plugin: a `device` view where
 * a TV or CLI's user enters its code and approves it. Point the server's `verificationUri` at
 * it, like `/auth/device`. Pass the client created with `deviceAuthorizationClient()`.
 */
export function deviceAuthorizationPlugin(client: DeviceAuthorizationClient) {
  return defineAuthPlugin({
    id: "device-authorization",
    views: {
      [DEVICE_VIEW]: ({ className }) => (
        <DeviceAuthorization className={className} client={client} />
      ),
    },
  });
}
