import { useNavigate, useRouterState } from "@tanstack/react-router";
import { ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";
import * as React from "react";

import { Alert, AlertDescription, AlertTitle } from "@/registry/ui-sdk/components/ui/alert";
import { Button, buttonVariants } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";

import { RouterLink } from "@/registry/ui-sdk/components/auth/auth-card";
import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { isAuthError } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import {
  reauthenticateParam,
  rememberReauthenticatingUser,
  takeReauthenticatingUser,
  useAuthPaths,
} from "@/registry/ui-sdk/lib/auth/paths";
import { useAccounts, useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

/**
 * A call refused because the session is too old for it. better-auth answers `SESSION_NOT_FRESH`
 * from fresh-only endpoints, and `SESSION_EXPIRED` from `deleteUser` without a password.
 */
export function isStaleSessionError(error: unknown) {
  return isAuthError(error, "SESSION_NOT_FRESH") || isAuthError(error, "SESSION_EXPIRED");
}

/**
 * Signs in again, to sign-in and back to this page, when nothing else can confirm the user. The
 * marker has sign in explain why it's asking; the remembered user id lets this page check, on
 * the way back, that it's still the same account.
 */
function SignInAgain() {
  const { freshSession: text } = useLocalization();
  const paths = useAuthPaths();
  const here = useRouterState({ select: (state) => state.location.href });
  const userId = useSession().data?.user.id;
  return (
    <RouterLink
      className={buttonVariants({ variant: "outline" })}
      href={`${paths.signIn}?${new URLSearchParams({ redirect: here, [reauthenticateParam]: "1" })}`}
      onClick={() => {
        if (userId) rememberReauthenticatingUser(userId);
      }}
    >
      {text.signInAgain}
    </RouterLink>
  );
}

/**
 * Warns, on the page "Sign in again" came back to, when the user signed in as a different
 * account than the one they were confirming: an action retried now would apply to it. Settings
 * renders it; render it on your own page if you compose the cards yourself. Without a
 * remembered user, like in a new tab, it shows nothing.
 */
export function ReauthenticationAlert({ user }: { user: User }) {
  const { freshSession: text } = useLocalization();
  const [otherAccount, setOtherAccount] = React.useState(false);

  React.useEffect(() => {
    const expected = takeReauthenticatingUser();
    if (expected !== null && expected !== user.id) setOtherAccount(true);
  }, [user.id]);

  if (!otherAccount) return null;
  return (
    <Alert data-testid="reauthenticate-other-account" variant="destructive">
      <ShieldAlertIcon />
      <AlertTitle>{text.otherAccountTitle}</AlertTitle>
      <AlertDescription>
        {format(text.otherAccountDescription, { email: user.email })}
      </AlertDescription>
    </Alert>
  );
}

function PasswordConfirm({ onConfirmed }: { onConfirmed: () => void }) {
  const { client, plugins } = useAuth();
  const { common, freshSession: text } = useLocalization();
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const here = useRouterState({ select: (state) => state.location.href });
  const email = useSession().data?.user.email ?? "";
  const check = useAuthValidators();
  // Fields are labelled by name, and the Security tab can ask in two cards at once.
  const name = `password${React.useId()}`;
  const submitError = useSubmitError({ INVALID_EMAIL_OR_PASSWORD: name });

  // Signing in again starts a new session, which is fresh.
  const signIn = useAuthMutation(
    (_client, password: string) => client.signIn.email({ email, password }),
    {
      toastErrors: false,
      onSuccess: async (data) => {
        // A second factor can't be asked for here: finish in its view and come back.
        const next = plugins.map((plugin) => plugin.afterSignIn?.(data)).find(Boolean);
        if (next) {
          await navigate({
            href: `${paths.view(next)}?${new URLSearchParams({ redirect: here })}`,
          });
          return;
        }
        onConfirmed();
      },
    },
  );

  const form = useAuthForm({
    defaultValues: { [name]: "" } as Record<string, string>,
    validators: {
      onSubmit: ({ value }) => fieldErrors({ [name]: check.password(value[name] ?? "") }),
      onSubmitAsync: async ({ value }) => {
        try {
          await signIn.mutateAsync(value[name] ?? "");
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
        <form.AppField name={name}>
          {(field) => <field.PasswordField autoFocus label={common.password} />}
        </form.AppField>
        <form.FormError />
        <form.SubmitButton>{text.submit}</form.SubmitButton>
      </form.FormWrapper>
    </form.AppForm>
  );
}

/**
 * Asks the user to prove it's them, inline, then calls `onConfirmed` to retry what needed a
 * fresh session: with their password, a plugin's method like a passkey, or by signing in again.
 */
export function FreshSessionPrompt({
  onConfirmed,
  onCancel,
}: {
  onConfirmed: () => void;
  onCancel?: () => void;
}) {
  const { emailAndPassword, plugins } = useAuth();
  const { common, freshSession: text } = useLocalization();
  const accounts = useAccounts();
  const titleId = React.useId();
  const hasPassword =
    emailAndPassword.enabled &&
    accounts.data?.some((account) => account.providerId === "credential");
  const methods = plugins.flatMap((plugin) =>
    (plugin.reauthenticateMethods ?? []).map((Method, index) => (
      <Method key={`${plugin.id}:${index}`} onConfirmed={onConfirmed} />
    )),
  );

  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-lg border bg-muted/40 p-4"
      role="region"
    >
      <div className="flex gap-3">
        <ShieldCheckIcon aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="flex flex-col gap-1">
          <h3 className="font-medium" id={titleId}>
            {text.title}
          </h3>
          <p className="text-sm text-muted-foreground">
            {hasPassword ? text.description : text.descriptionNoPassword}
          </p>
        </div>
      </div>
      {accounts.isPending ? (
        <Skeleton className="h-16" />
      ) : (
        hasPassword && <PasswordConfirm onConfirmed={onConfirmed} />
      )}
      <div className="flex flex-wrap gap-2">
        {methods}
        {!hasPassword && !accounts.isPending && <SignInAgain />}
        {onCancel && (
          <Button onClick={onCancel} type="button" variant="ghost">
            {common.cancel}
          </Button>
        )}
      </div>
    </section>
  );
}

/**
 * For a card whose call may need a fresh session: `confirm(error, retry)` returns `true`, and
 * shows `prompt`, when the error is a stale session; once the user confirms, `retry` runs.
 */
export function useFreshSession() {
  const [retry, setRetry] = React.useState<(() => void) | null>(null);
  return {
    confirm(error: unknown, again: () => void) {
      if (!isStaleSessionError(error)) return false;
      setRetry(() => again);
      return true;
    },
    pending: retry !== null,
    prompt: retry && (
      <FreshSessionPrompt
        onCancel={() => setRetry(null)}
        onConfirmed={() => {
          setRetry(null);
          retry();
        }}
      />
    ),
  };
}
