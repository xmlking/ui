import { queryOptions, useQuery } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import { CheckIcon, CopyIcon, KeyRoundIcon, TriangleAlertIcon } from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/registry/ui-sdk/components/ui/dialog";
import { Input } from "@/registry/ui-sdk/components/ui/input";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";

import type {
  ApiKey,
  ApiKeyClient,
} from "@/registry/ui-sdk/components/auth/api-key/api-key-client";
import { ConfirmDialog, FormDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import {
  fieldErrors,
  useAuthForm,
  useSubmitError,
} from "@/registry/ui-sdk/components/auth/auth-form";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { AuthClientError, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { authKeys, useAuthMutation } from "@/registry/ui-sdk/lib/auth/queries";

export const apiKeyText = {
  title: "API keys",
  description: "Keys for scripts and other apps to call the API as you.",
  organizationTitle: "Organization API keys",
  organizationDescription: "Keys for scripts and other apps to call the API for this organization.",
  create: "Create API key",
  createTitle: "Create an API key",
  createDescription: "Name it after what will use it, so you know which to delete later.",
  createSubmit: "Create key",
  name: "Name",
  namePlaceholder: "Deploy script",
  nameRequired: "Give it a name.",
  expires: "Expires",
  never: "Never",
  days: "In {days} days",
  createdTitle: "Copy your API key",
  createdDescription: "Store it somewhere safe. You won't be able to see it again.",
  keyLabel: "API key",
  copy: "Copy",
  copied: "Copied",
  copiedToast: "API key copied.",
  done: "Done",
  empty: "No API keys yet.",
  unnamed: "Unnamed key",
  disabled: "Disabled",
  expired: "Expired",
  expiresOn: "Expires {date}",
  neverExpires: "Never expires",
  lastUsed: "Last used {date}",
  neverUsed: "Never used",
  edit: "Edit",
  editKey: "Edit {name}",
  editTitle: "Edit {name}",
  enabled: "Enabled",
  enabledDescription: "A disabled key is refused until you enable it again.",
  saved: "Saved {name}.",
  delete: "Delete",
  deleteKey: "Delete {name}",
  deleteTitle: "Delete {name}?",
  deleteDescription: "Anything still using this key will stop working.",
  deleted: "Deleted {name}.",
};

export type ApiKeyCardOptions = {
  /** Expiry choices, in days, `null` for never; the first is the default. */
  expiresIn?: (number | null)[];
  /** The server's configuration for these keys, when it has more than one. */
  configId?: string;
};

const DEFAULT_EXPIRY = [30, 60, 90, 365, null];
const NEVER = "never";
const DAY = 24 * 3600;

export const apiKeysKey = (organizationId?: string) =>
  [...authKeys.all, "api-keys", organizationId ?? "user"] as const;

export const apiKeysQueryOptions = (client: ApiKeyClient, organizationId?: string) =>
  queryOptions({
    queryKey: apiKeysKey(organizationId),
    queryFn: () =>
      unwrap(client.apiKey.list(organizationId ? { query: { organizationId } } : undefined)),
  });

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function useApiKeyText() {
  return useLocalization("apiKey", apiKeyText);
}

/** The new key's secret, shown once, with a copy button. */
function CreatedKeyDialog({ secret, onClose }: { secret: string | null; onClose: () => void }) {
  const text = useApiKeyText();
  const [copied, setCopied] = React.useState(false);
  return (
    <Dialog
      onOpenChange={(open) => {
        if (open) return;
        setCopied(false);
        onClose();
      }}
      open={secret !== null}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{text.createdTitle}</DialogTitle>
          <DialogDescription className="flex items-start gap-2">
            <TriangleAlertIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {text.createdDescription}
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input
            aria-label={text.keyLabel}
            className="font-mono"
            onFocus={(event) => event.currentTarget.select()}
            readOnly
            value={secret ?? ""}
          />
          <Button
            onClick={async () => {
              await navigator.clipboard.writeText(secret ?? "");
              setCopied(true);
              toast.success(text.copiedToast);
            }}
            type="button"
            variant="outline"
          >
            {copied ? <CheckIcon aria-hidden="true" /> : <CopyIcon aria-hidden="true" />}
            {copied ? text.copied : text.copy}
          </Button>
        </div>
        <DialogFooter>
          <Button
            onClick={() => {
              setCopied(false);
              onClose();
            }}
            type="button"
          >
            {text.done}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function CreateApiKeyDialog({
  client,
  organizationId,
  options,
}: {
  client: ApiKeyClient;
  organizationId?: string;
  options: ApiKeyCardOptions;
}) {
  const text = useApiKeyText();
  const [open, setOpen] = React.useState(false);
  const [secret, setSecret] = React.useState<string | null>(null);
  const choices = options.expiresIn ?? DEFAULT_EXPIRY;
  const submitError = useSubmitError({
    INVALID_NAME_LENGTH: "keyName",
    NAME_REQUIRED: "keyName",
    EXPIRES_IN_IS_TOO_SMALL: "expiresIn",
    EXPIRES_IN_IS_TOO_LARGE: "expiresIn",
  });
  const create = useAuthMutation(
    (_client, value: { name: string; days: number | null }) =>
      client.apiKey.create({
        name: value.name,
        expiresIn: value.days === null ? null : value.days * DAY,
        organizationId,
        configId: options.configId,
      }),
    {
      invalidates: [apiKeysKey(organizationId)],
      toastErrors: false,
      onSuccess: (created) => {
        setOpen(false);
        setSecret(created.key);
      },
    },
  );
  const defaults = { keyName: "", expiresIn: String(choices[0] ?? NEVER) };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ keyName: value.keyName.trim() ? undefined : text.nameRequired }),
      onSubmitAsync: async ({ value }) => {
        try {
          await create.mutateAsync({
            name: value.keyName.trim(),
            days: value.expiresIn === NEVER ? null : Number(value.expiresIn),
          });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
    onSubmit: ({ formApi }) => formApi.reset(defaults),
  });
  return (
    <>
      <form.AppForm>
        <FormDialog
          description={text.createDescription}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) form.reset();
          }}
          open={open}
          submit={<form.SubmitButton>{text.createSubmit}</form.SubmitButton>}
          title={text.createTitle}
          trigger={<Button variant="outline">{text.create}</Button>}
        >
          <form.FormWrapper>
            <div className="grid gap-4">
              <form.AppField name="keyName">
                {(field) => (
                  <field.TextField
                    autoComplete="off"
                    label={text.name}
                    placeholder={text.namePlaceholder}
                  />
                )}
              </form.AppField>
              <form.AppField name="expiresIn">
                {(field) => (
                  <field.SelectField
                    label={text.expires}
                    options={choices.map((days) => ({
                      value: String(days ?? NEVER),
                      label: days === null ? text.never : format(text.days, { days }),
                    }))}
                  />
                )}
              </form.AppField>
            </div>
            <form.FormError />
          </form.FormWrapper>
        </FormDialog>
      </form.AppForm>
      <CreatedKeyDialog onClose={() => setSecret(null)} secret={secret} />
    </>
  );
}

function EditApiKeyDialog({
  client,
  apiKey,
  name,
  organizationId,
}: {
  client: ApiKeyClient;
  apiKey: ApiKey;
  name: string;
  organizationId?: string;
}) {
  const { common } = useLocalization();
  const text = useApiKeyText();
  const [open, setOpen] = React.useState(false);
  const submitError = useSubmitError({ INVALID_NAME_LENGTH: "keyName" });
  const update = useAuthMutation(
    (_client, value: { name: string; enabled: boolean }) =>
      client.apiKey.update({ keyId: apiKey.id, configId: apiKey.configId, ...value }),
    {
      invalidates: [apiKeysKey(organizationId)],
      toastErrors: false,
      onSuccess: (_data, value) => {
        setOpen(false);
        toast.success(format(text.saved, { name: value.name }));
      },
    },
  );
  const defaults = { keyName: apiKey.name ?? "", enabled: apiKey.enabled };
  const form = useAuthForm({
    defaultValues: defaults,
    validators: {
      onSubmit: ({ value }) =>
        fieldErrors({ keyName: value.keyName.trim() ? undefined : text.nameRequired }),
      onSubmitAsync: async ({ value }) => {
        try {
          await update.mutateAsync({ name: value.keyName.trim(), enabled: value.enabled });
        } catch (error) {
          return submitError(error);
        }
        return undefined;
      },
    },
  });
  return (
    <form.AppForm>
      <FormDialog
        onOpenChange={(next) => {
          setOpen(next);
          if (next) form.reset(defaults);
        }}
        open={open}
        submit={<form.SubmitButton>{common.save}</form.SubmitButton>}
        title={format(text.editTitle, { name })}
        trigger={
          <Button aria-label={format(text.editKey, { name })} size="sm" variant="ghost">
            {text.edit}
          </Button>
        }
      >
        <form.FormWrapper>
          <div className="grid gap-4">
            <form.AppField name="keyName">
              {(field) => <field.TextField autoComplete="off" label={text.name} />}
            </form.AppField>
            <form.AppField name="enabled">
              {(field) => (
                <field.CheckboxField description={text.enabledDescription} label={text.enabled} />
              )}
            </form.AppField>
          </div>
          <form.FormError />
        </form.FormWrapper>
      </FormDialog>
    </form.AppForm>
  );
}

function ApiKeyRow({
  client,
  apiKey,
  organizationId,
}: {
  client: ApiKeyClient;
  apiKey: ApiKey;
  organizationId?: string;
}) {
  const text = useApiKeyText();
  const name = apiKey.name || text.unnamed;
  const expiresAt = apiKey.expiresAt ? new Date(apiKey.expiresAt) : null;
  const [now] = React.useState(Date.now);
  const expired = expiresAt !== null && expiresAt.getTime() <= now;
  const remove = useAuthMutation(
    () => client.apiKey.delete({ keyId: apiKey.id, configId: apiKey.configId }),
    { invalidates: [apiKeysKey(organizationId)], toastErrors: false },
  );
  return (
    <li className="flex items-center gap-3 py-3">
      <KeyRoundIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate font-medium">{name}</span>
          {!apiKey.enabled && <Badge variant="secondary">{text.disabled}</Badge>}
          {expired && <Badge variant="destructive">{text.expired}</Badge>}
        </span>
        <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
          {apiKey.start && <code className="font-mono">{apiKey.start}…</code>}
          <span>
            {expiresAt
              ? format(text.expiresOn, { date: dateFormat.format(expiresAt) })
              : text.neverExpires}
          </span>
          <span>
            {apiKey.lastRequest
              ? format(text.lastUsed, { date: dateFormat.format(new Date(apiKey.lastRequest)) })
              : text.neverUsed}
          </span>
        </span>
      </span>
      <EditApiKeyDialog
        apiKey={apiKey}
        client={client}
        name={name}
        organizationId={organizationId}
      />
      <ConfirmDialog
        confirm={text.delete}
        description={text.deleteDescription}
        onConfirm={() => remove.mutateAsync()}
        onConfirmed={() => toast.success(format(text.deleted, { name }))}
        title={format(text.deleteTitle, { name })}
        trigger={
          <Button aria-label={format(text.deleteKey, { name })} size="sm" variant="ghost">
            {text.delete}
          </Button>
        }
      />
    </li>
  );
}

/**
 * API keys: the user's own, or with `organizationId`, the organization's. Create shows the
 * secret once; each key can be renamed, disabled and deleted. An organization's card hides
 * itself from members whose role can't read its keys.
 */
export function ApiKeysCard({
  client,
  organizationId,
  options = {},
}: {
  client: ApiKeyClient;
  organizationId?: string;
  options?: ApiKeyCardOptions;
}) {
  const text = useApiKeyText();
  const keys = useQuery(apiKeysQueryOptions(client, organizationId));
  const denied =
    keys.error instanceof AuthClientError &&
    (keys.error.code === "INSUFFICIENT_API_KEY_PERMISSIONS" ||
      keys.error.code === "USER_NOT_MEMBER_OF_ORGANIZATION");
  if (organizationId && denied) return null;
  const title = organizationId ? text.organizationTitle : text.title;
  return (
    <SettingsCard
      action={
        <CreateApiKeyDialog client={client} options={options} organizationId={organizationId} />
      }
      description={organizationId ? text.organizationDescription : text.description}
      title={title}
    >
      {keys.isPending ? (
        <Skeleton className="h-16" />
      ) : keys.data?.apiKeys.length ? (
        <ul aria-label={title} className="divide-y">
          {keys.data.apiKeys.map((apiKey) => (
            <ApiKeyRow
              apiKey={apiKey}
              client={client}
              key={apiKey.id}
              organizationId={organizationId}
            />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{text.empty}</p>
      )}
    </SettingsCard>
  );
}
