import { createColumnHelper, tableFeatures, useTable } from "@tanstack/react-table";
import { MonitorIcon, SmartphoneIcon } from "lucide-react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/registry/ui-sdk/components/ui/table";

import {
  FreshSessionPrompt,
  isStaleSessionError,
} from "@/registry/ui-sdk/components/auth/settings/fresh-session";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { Session } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import {
  authKeys,
  useAuthMutation,
  useSession,
  useSessions,
} from "@/registry/ui-sdk/lib/auth/queries";

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, "Edge"],
  [/OPR\/|Opera/, "Opera"],
  [/Firefox\//, "Firefox"],
  [/Chrome\/|CriOS\//, "Chrome"],
  [/Safari\//, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone|iPad|iPod/, "iOS"],
  [/Android/, "Android"],
  [/CrOS/, "ChromeOS"],
  [/Mac OS X|Macintosh/, "macOS"],
  [/Windows/, "Windows"],
  [/Linux/, "Linux"],
];

/** A session's user agent as "Chrome on macOS", or `undefined` when it's not recognizable. */
export function describeDevice(userAgent: string | null | undefined) {
  if (!userAgent) return undefined;
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const os = SYSTEMS.find(([pattern]) => pattern.test(userAgent))?.[1];
  if (!browser || !os) return undefined;
  return { browser, os, mobile: /Mobi|iPhone|iPad|Android/.test(userAgent) };
}

function useDeviceName(session: Session) {
  const { sessionsCard: text } = useLocalization();
  const device = describeDevice(session.userAgent);
  return device
    ? format(text.deviceOn, { browser: device.browser, os: device.os })
    : (session.userAgent ?? text.unknownDevice);
}

function DeviceCell({ session }: { session: Session }) {
  const { sessionsCard: text } = useLocalization();
  const current = useSession().data?.session.token === session.token;
  const name = useDeviceName(session);
  const Icon = describeDevice(session.userAgent)?.mobile ? SmartphoneIcon : MonitorIcon;
  return (
    <span className="flex items-center gap-2">
      <Icon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
      <span className="truncate">{name}</span>
      {current && <Badge variant="secondary">{text.thisDevice}</Badge>}
    </span>
  );
}

const relative = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["day", 86_400_000],
  ["hour", 3_600_000],
  ["minute", 60_000],
];

function LastActiveCell({ date }: { date: Date }) {
  const time = new Date(date);
  const elapsed = time.getTime() - Date.now();
  const [unit, size] = UNITS.find(([, ms]) => Math.abs(elapsed) >= ms) ?? ["minute", 60_000];
  return (
    <time className="text-muted-foreground" dateTime={time.toISOString()}>
      {relative.format(Math.round(elapsed / size), unit)}
    </time>
  );
}

function RevokeCell({ session }: { session: Session }) {
  const { sessionsCard: text } = useLocalization();
  const current = useSession().data?.session.token === session.token;
  const name = useDeviceName(session);
  const revoke = useAuthMutation((client) => client.revokeSession({ token: session.token }), {
    invalidates: [authKeys.sessions()],
    successMessage: format(text.revoked, { device: name }),
  });
  // This device signs out from the user menu, which also leaves the page.
  if (current) return null;
  return (
    <Button
      aria-busy={revoke.isPending || undefined}
      aria-label={format(text.revokeDevice, { device: name })}
      disabled={revoke.isPending}
      onClick={() => revoke.mutate()}
      size="sm"
      variant="ghost"
    >
      {revoke.isPending && <Spinner data-icon="inline-start" />}
      {text.revoke}
    </Button>
  );
}

function HeaderText({ name }: { name: "device" | "lastActive" }) {
  return useLocalization().sessionsCard[name];
}

const features = tableFeatures({});
const column = createColumnHelper<typeof features, Session>();
const columns = column.columns([
  column.display({
    id: "device",
    header: () => <HeaderText name="device" />,
    cell: ({ row }) => <DeviceCell session={row.original} />,
  }),
  column.accessor("updatedAt", {
    header: () => <HeaderText name="lastActive" />,
    cell: ({ getValue }) => <LastActiveCell date={getValue()} />,
  }),
  column.display({
    id: "actions",
    cell: ({ row }) => <RevokeCell session={row.original} />,
  }),
]);
const NO_SESSIONS: Session[] = [];

/** Every signed-in device, with a way to sign each out. */
export function SessionsCard() {
  const { sessionsCard: text } = useLocalization();
  const sessions = useSessions();
  const data = sessions.data ?? NO_SESSIONS;
  const table = useTable({ features, columns, data, getRowId: (session) => session.id });
  const revokeOthers = useAuthMutation((client) => client.revokeOtherSessions(), {
    invalidates: [authKeys.sessions()],
    successMessage: text.othersRevoked,
  });

  return (
    <SettingsCard
      action={
        data.length > 1 && (
          <Button
            aria-busy={revokeOthers.isPending || undefined}
            disabled={revokeOthers.isPending}
            onClick={() => revokeOthers.mutate()}
            variant="outline"
          >
            {revokeOthers.isPending && <Spinner data-icon="inline-start" />}
            {text.revokeOthers}
          </Button>
        )
      }
      description={text.description}
      title={text.title}
    >
      {sessions.isPending ? (
        <Skeleton className="h-24" />
      ) : isStaleSessionError(sessions.error) ? (
        // better-auth lists sessions to a fresh session only.
        <FreshSessionPrompt onConfirmed={() => void sessions.refetch()} />
      ) : (
        <Table aria-label={text.title}>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id}>
                {group.headers.map((header) => (
                  <TableHead key={header.id}>
                    {header.isPlaceholder ? null : <table.FlexRender header={header} />}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell
                    className={cell.column.id === "actions" ? "text-end" : undefined}
                    key={cell.id}
                  >
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </SettingsCard>
  );
}
