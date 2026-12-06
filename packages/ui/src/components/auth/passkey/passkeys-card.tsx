import { queryOptions, useQuery } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import { FingerprintIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import type {
  Passkey,
  PasskeyClient,
} from "@/registry/ui-sdk/components/auth/passkey/passkey-client";
import { describeDevice } from "@/registry/ui-sdk/components/auth/settings/sessions-card";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export const passkeyText = {
  confirm: "Use a passkey",
  signIn: "Sign in with a passkey",
  title: "Passkeys",
  description: "Sign in with your fingerprint, face or screen lock instead of a password.",
  add: "Add a passkey",
  added: "Passkey added.",
  remove: "Remove",
  removePasskey: "Remove {name}",
  removed: "Removed {name}.",
  empty: "No passkeys yet.",
  addedOn: "Added {date}",
  unnamed: "Passkey",
  rename: "Rename",
  renamePasskey: "Rename {name}",
  newName: "Name",
  nameRequired: "Give it a name.",
  renamed: "Renamed to {name}.",
};

const subscribe = () => () => {};

/** WebAuthn exists in this browser; false on the server, so the first render matches. */
export function usePasskeySupport() {
  return React.useSyncExternalStore(
    subscribe,
    () => typeof window.PublicKeyCredential !== "undefined",
    () => false,
  );
}

const passkeysKey = () => [...authKeys.all, "passkeys"] as const;

export const passkeysQueryOptions = (client: PasskeyClient) =>
  queryOptions({
    queryKey: passkeysKey(),
    queryFn: () => unwrap(client.passkey.listUserPasskeys()),
  });

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function RenameForm({
  client,
  passkey,
  onDone,
}: {
  client: PasskeyClient;
  passkey: Passkey;
  onDone: () => void;
}) {
  const { common } = useLocalization();
  const text = useLocalization("passkey", passkeyText);
  const submitError = useSubmitError();
  // Fields are labelled by name, and every row can be renamed.
  const field = `passkey-${passkey.id}`;
  const rename = useAuthMutation(
    (_client, name: string) => client.passkey.updatePasskey({ id: passkey.id, name }),
    {
      invalidates: [passkeysKey()],
      toastErrors: false,
      onSuccess: (_data, name) => {
        toast.success(format(text.renamed, { name }));
        onDone();
      },
    },
  );
  const form = useAuthForm({
    defaultValues: { [field]: passkey.name ?? "" } as Record<string, string>,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ [field]: value[field]?.trim() ? undefined : text.nameRequired }),
      onSubmitAsync: async ({ value }) => {
        try {
          await rename.mutateAsync(value[field]!.trim());
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  return (
    <form.AppForm>
      <form.FormWrapper className="flex-1">
        <div className="flex flex-wrap items-start gap-2">
          <form.AppField name={field}>
            {(control) => (
              <control.TextField
                autoFocus
                classNames={{ base: "min-w-40 flex-1", label: "sr-only" }}
                label={text.newName}
                onKeyDown={(event) => {
                  if (event.key === "Escape") onDone();
                }}
              />
            )}
          </form.AppField>
          <Button onClick={onDone} size="sm" type="button" variant="ghost">
            {common.cancel}
          </Button>
          <form.SubmitButton size="sm">{common.save}</form.SubmitButton>
        </div>
        <form.FormError />
      </form.FormWrapper>
    </form.AppForm>
  );
}

function PasskeyRow({ client, passkey }: { client: PasskeyClient; passkey: Passkey }) {
  const text = useLocalization("passkey", passkeyText);
  const [renaming, setRenaming] = React.useState(false);
  const name = passkey.name || text.unnamed;
  const remove = useAuthMutation(() => client.passkey.deletePasskey({ id: passkey.id }), {
    invalidates: [passkeysKey()],
    successMessage: format(text.removed, { name }),
  });
  if (renaming) {
    return (
      <li className="flex items-start gap-3 py-3">
        <FingerprintIcon
          aria-hidden="true"
          className="mt-2 size-5 shrink-0 text-muted-foreground"
        />
        <RenameForm client={client} onDone={() => setRenaming(false)} passkey={passkey} />
      </li>
    );
  }
  return (
    <li className="flex items-center gap-3 py-3">
      <FingerprintIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <span className="grid flex-1">
        <span className="font-medium">{name}</span>
        <span className="text-xs text-muted-foreground">
          {format(text.addedOn, { date: dateFormat.format(new Date(passkey.createdAt)) })}
        </span>
      </span>
      <Button
        aria-label={format(text.renamePasskey, { name })}
        onClick={() => setRenaming(true)}
        size="sm"
        variant="ghost"
      >
        {text.rename}
      </Button>
      <Button
        aria-busy={remove.isPending || undefined}
        aria-label={format(text.removePasskey, { name })}
        disabled={remove.isPending}
        onClick={() => remove.mutate()}
        size="sm"
        variant="ghost"
      >
        {remove.isPending && <Spinner data-icon="inline-start" />}
        {text.remove}
      </Button>
    </li>
  );
}

/** The user's passkeys, named after the device that made them, with add, rename and remove. */
export function PasskeysCard({ client }: { client: PasskeyClient }) {
  const { sessionsCard } = useLocalization();
  const text = useLocalization("passkey", passkeyText);
  const supported = usePasskeySupport();
  const passkeys = useQuery(passkeysQueryOptions(client));
  const add = useAuthMutation(
    () => {
      const device = describeDevice(navigator.userAgent);
      return client.passkey.addPasskey({
        name: device
          ? format(sessionsCard.deviceOn, { browser: device.browser, os: device.os })
          : undefined,
      });
    },
    { invalidates: [passkeysKey()], successMessage: text.added },
  );

  return (
    <SettingsCard
      action={
        supported && (
          <Button
            aria-busy={add.isPending || undefined}
            disabled={add.isPending}
            onClick={() => add.mutate()}
            variant="outline"
          >
            {add.isPending && <Spinner data-icon="inline-start" />}
            {text.add}
          </Button>
        )
      }
      description={text.description}
      title={text.title}
    >
      {passkeys.isPending ? (
        <Skeleton className="h-16" />
      ) : passkeys.data?.length ? (
        <ul aria-label={text.title} className="divide-y">
          {passkeys.data.map((passkey) => (
            <PasskeyRow client={client} key={passkey.id} passkey={passkey} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{text.empty}</p>
      )}
    </SettingsCard>
  );
}
