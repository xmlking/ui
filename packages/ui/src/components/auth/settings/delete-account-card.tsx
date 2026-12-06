import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import { MailCheckIcon, TriangleAlertIcon } from "lucide-react";
import * as React from "react";

import { Alert, AlertDescription, AlertTitle } from "@/registry/ui-sdk/components/ui/alert";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/registry/ui-sdk/components/ui/alert-dialog";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";

import {
  fieldErrors,
  useAuthForm,
  useAuthValidators,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { OpenInboxButton } from "@/registry/ui-sdk/components/auth/open-inbox-button";
import { useFreshSession } from "@/registry/ui-sdk/components/auth/settings/fresh-session";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { absoluteURL, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";
import { authKeys, useAccounts, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

// better-auth's answer when `sendDeleteAccountVerification` emailed a link instead.
const VERIFICATION_SENT = "Verification email sent";

function ConfirmDelete({ onSent }: { onSent: () => void }) {
  const { common, deleteCard: text } = useLocalization();
  const paths = useAuthPaths();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const check = useAuthValidators();
  const fresh = useFreshSession();
  const submitError = useSubmitError({ INVALID_PASSWORD: "password" });
  const accounts = useAccounts();
  const hasPassword = accounts.data?.some((account) => account.providerId === "credential");

  const remove = useAuthMutation(
    (client, password: string | undefined) =>
      client.deleteUser({
        password,
        // Where the emailed link lands once it has deleted the account.
        callbackURL: absoluteURL(paths.signIn),
      }),
    {
      invalidates: [],
      toastErrors: false,
      onSuccess: async (data) => {
        if (data.message === VERIFICATION_SENT) {
          onSent();
          return;
        }
        queryClient.setQueryData(authKeys.session(), null);
        queryClient.removeQueries({ queryKey: authKeys.all, type: "inactive" });
        toast.success(text.deleted);
        await navigate({ href: paths.signIn, replace: true });
      },
    },
  );

  const form = useAuthForm({
    defaultValues: { password: "" },
    validators: {
      onSubmit: ({ value }) =>
        hasPassword ? fieldErrors({ password: check.password(value.password) }) : undefined,
      onSubmitAsync: async ({ value }) => {
        try {
          await remove.mutateAsync(hasPassword ? value.password : undefined);
        } catch (error) {
          // Without a password, better-auth deletes from a fresh session only.
          if (fresh.confirm(error, () => void form.handleSubmit())) return undefined;
          return submitError(error);
        }
        return undefined;
      },
    },
  });

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogMedia className="bg-destructive/10 text-destructive">
          <TriangleAlertIcon />
        </AlertDialogMedia>
        <AlertDialogTitle>{text.confirmTitle}</AlertDialogTitle>
        <AlertDialogDescription>{text.confirm}</AlertDialogDescription>
      </AlertDialogHeader>
      {accounts.isPending ? (
        <Skeleton className="h-24" />
      ) : (
        (fresh.prompt ?? (
          <form.AppForm>
            <form.FormWrapper>
              {hasPassword && (
                <form.AppField name="password">
                  {(field) => <field.PasswordField autoFocus label={text.password} />}
                </form.AppField>
              )}
              <form.FormError />
              <AlertDialogFooter>
                <AlertDialogCancel>{common.cancel}</AlertDialogCancel>
                <form.SubmitButton variant="destructive">{text.submit}</form.SubmitButton>
              </AlertDialogFooter>
            </form.FormWrapper>
          </form.AppForm>
        ))
      )}
    </>
  );
}

/**
 * Deletes the account, after a confirmation that asks for the password when it has one.
 * Accounts without one need a fresh session, which the card asks to confirm. With the
 * server's `sendDeleteAccountVerification`, it says to check the inbox instead.
 * Shown with `<AuthProvider deleteUser>`, to match better-auth's `user.deleteUser.enabled`.
 */
export function DeleteAccountCard({ user }: { user: User }) {
  const { deleteUser } = useAuth();
  const { deleteCard: text } = useLocalization();
  const [open, setOpen] = React.useState(false);
  const [sent, setSent] = React.useState(false);
  if (!deleteUser) return null;

  return (
    <SettingsCard
      action={
        !sent && (
          <AlertDialog onOpenChange={setOpen} open={open}>
            <AlertDialogTrigger render={<Button variant="destructive" />}>
              {text.start}
            </AlertDialogTrigger>
            <AlertDialogContent>
              <ConfirmDelete
                onSent={() => {
                  setOpen(false);
                  setSent(true);
                }}
              />
            </AlertDialogContent>
          </AlertDialog>
        )
      }
      className="border-destructive/40"
      description={text.description}
      title={text.title}
    >
      {sent ? (
        <div className="flex flex-col gap-4">
          <Alert>
            <MailCheckIcon />
            <AlertTitle>{text.sentTitle}</AlertTitle>
            <AlertDescription>{format(text.sent, { email: user.email })}</AlertDescription>
          </Alert>
          <OpenInboxButton className="self-start" email={user.email} variant="outline" />
        </div>
      ) : undefined}
    </SettingsCard>
  );
}
