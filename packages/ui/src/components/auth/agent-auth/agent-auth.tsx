import { useQuery } from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";
import { BotIcon, CircleCheckIcon, CircleXIcon, FingerprintIcon } from "lucide-react";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";
import { Button } from "@/registry/ui-sdk/components/ui/button";
import { Checkbox } from "@/registry/ui-sdk/components/ui/checkbox";
import { Skeleton } from "@/registry/ui-sdk/components/ui/skeleton";
import { Spinner } from "@/registry/ui-sdk/components/ui/spinner";

import type {
  AgentAuthClient,
  AgentRecord,
} from "@/registry/ui-sdk/components/auth/agent-auth/agent-auth-client";
import { AuthCard, RouterRedirect } from "@/registry/ui-sdk/components/auth/auth-card";
import { ConfirmDialog } from "@/registry/ui-sdk/components/auth/auth-dialog";
import { SettingsCard } from "@/registry/ui-sdk/components/auth/settings/settings-card";
import type { AuthErrorShape, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { AuthClientError, errorMessage, unwrap } from "@/registry/ui-sdk/lib/auth/errors";
import { format } from "@/registry/ui-sdk/lib/auth/localization";
import { useAuthPaths, useSearchParam } from "@/registry/ui-sdk/lib/auth/paths";
import { defineAuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { authKeys, useAuthMutation, useSession } from "@/registry/ui-sdk/lib/auth/queries";

export const agentAuthText = {
  approvalTitle: "Approve agent access",
  approvalDescription: "Review what this agent wants to do for you. Allow only what you expect.",
  requested: "It asks to",
  reason: "Why: {reason}",
  limits: "Limits: {limits}",
  delegated: "Acts for you",
  autonomous: "Acts on its own",
  host: "From {host}",
  strengthNone: "No extra check",
  strengthSession: "Recent sign-in",
  strengthWebauthn: "Passkey required",
  allow: "Allow selected",
  allowAgent: "Allow",
  deny: "Deny",
  approvedTitle: "Access approved",
  approvedDescription:
    "The agent can now do what you allowed. Revoke it anytime in Settings, Security.",
  deniedTitle: "Access denied",
  deniedDescription: "The agent didn't get access.",
  nothingPending: "This agent isn't asking for anything right now.",
  missingAgent: "This link is missing the agent. Open the link the agent gave you again.",
  newAgentTitle: "Connect an agent?",
  newAgentDescription:
    "An agent asks to act for you. Check the code matches the one it shows, and allow it only if you started it. Its requests show in Settings, Security once it's yours.",
  code: "Code",
  passkeyNeeded: "Allowing this needs a passkey, and this app can't ask for one.",
  title: "Agents",
  description: "AI agents and tools you've let act for you, and what each may do.",
  empty: "No agents have access to your account.",
  active: "Allowed",
  pending: "Waiting",
  denied: "Denied",
  revoked: "Revoked",
  lastUsed: "Last used {date}",
  neverUsed: "Never used",
  revoke: "Revoke",
  revokeCapability: "Revoke {capability} from {agent}",
  revokeTitle: "Revoke {capability}?",
  revokeDescription: "{agent} loses this right away. It can ask again later.",
  revokedToast: "Revoked {capability} from {agent}.",
};

export const AGENT_VIEW = "agent";

/** One capability an agent has or asks for, parsed from the plugin's loose grant records. */
export type AgentGrant = {
  capability: string;
  description?: string;
  status: "active" | "pending" | "denied" | "revoked";
  approvalStrength: "none" | "session" | "webauthn";
  reason?: string;
  constraints?: Record<string, unknown>;
};

/** The passkey ceremony for a `webauthn` capability: `startAuthentication` from @simplewebauthn/browser. */
export type AuthenticateWithPasskey = (
  options: Record<string, unknown>,
) => Promise<Record<string, unknown>>;

type Catalog = Map<string, Record<string, unknown>>;

/** A loose field as text: the plugin's records type their fields `unknown`. */
const asText = (value: unknown) =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : "";

const STATUSES = ["active", "pending", "denied", "revoked"] as const;

function parseGrants(agent: AgentRecord, catalog: Catalog): AgentGrant[] {
  return agent.agent_capability_grants
    .map((grant): AgentGrant => {
      const capability = asText(grant.capability);
      const offered = catalog.get(capability) ?? {};
      const status = STATUSES.find((one) => one === grant.status) ?? "pending";
      const strength = offered.approval_strength;
      return {
        capability,
        status,
        description:
          typeof grant.description === "string"
            ? grant.description
            : typeof offered.description === "string"
              ? offered.description
              : undefined,
        approvalStrength: strength === "webauthn" || strength === "none" ? strength : "session",
        reason: typeof grant.reason === "string" ? grant.reason : undefined,
        constraints:
          grant.constraints && typeof grant.constraints === "object"
            ? (grant.constraints as Record<string, unknown>)
            : undefined,
      };
    })
    .filter((grant) => grant.capability);
}

const agentKeys = {
  all: () => [...authKeys.all, "agent-auth"] as const,
  catalog: () => [...authKeys.all, "agent-auth", "capabilities"] as const,
  agent: (id: string) => [...authKeys.all, "agent-auth", "agent", id] as const,
  agents: () => [...authKeys.all, "agent-auth", "agents"] as const,
};

function useCatalog(client: AgentAuthClient) {
  return useQuery({
    queryKey: agentKeys.catalog(),
    queryFn: async () => {
      const { capabilities } = await unwrap(client.capability.list({ query: { limit: 100 } }));
      return new Map(capabilities.map((one) => [asText(one.name), one])) as Catalog;
    },
    staleTime: 60_000,
  });
}

function useText() {
  return useLocalization("agentAuth", agentAuthText);
}

function StrengthBadge({ strength }: { strength: AgentGrant["approvalStrength"] }) {
  const text = useText();
  if (strength === "webauthn") {
    return (
      <Badge variant="outline">
        <FingerprintIcon aria-hidden="true" data-icon="inline-start" />
        {text.strengthWebauthn}
      </Badge>
    );
  }
  return (
    <Badge variant="secondary">
      {strength === "none" ? text.strengthNone : text.strengthSession}
    </Badge>
  );
}

const describeLimits = (constraints: Record<string, unknown>) =>
  Object.entries(constraints)
    .map(
      ([name, rule]) => `${name} ${typeof rule === "object" ? JSON.stringify(rule) : asText(rule)}`,
    )
    .join(", ");

function Done({ approved, className }: { approved: boolean; className?: string }) {
  const text = useText();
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

const webauthnOptions = (error: AuthErrorShape) => {
  const shape = error as AuthErrorShape & { error?: string; webauthn_options?: unknown };
  return shape.error === "webauthn_required"
    ? ((shape.webauthn_options ?? {}) as Record<string, unknown>)
    : undefined;
};

function Approval({
  client,
  agentId,
  userCode,
  authenticateWithPasskey,
  className,
}: {
  client: AgentAuthClient;
  agentId: string;
  userCode?: string;
  authenticateWithPasskey?: AuthenticateWithPasskey;
  className?: string;
}) {
  const text = useText();
  const { localization } = useAuth();
  const catalog = useCatalog(client);
  const agent = useQuery({
    queryKey: agentKeys.agent(agentId),
    queryFn: () => unwrap(client.agent.get({ query: { agent_id: agentId } })),
    retry: false,
  });
  const [unchecked, setUnchecked] = React.useState<string[]>([]);
  const [done, setDone] = React.useState<"approved" | "denied" | null>(null);
  const answer = useAuthMutation(
    async (
      _client,
      // Without `capabilities`, everything the agent asks for.
      decision: { approve: boolean; capabilities?: string[] },
    ): Promise<AuthResult<unknown>> => {
      const body = {
        agent_id: agentId,
        user_code: userCode,
        action: decision.approve ? ("approve" as const) : ("deny" as const),
        capabilities: decision.approve ? decision.capabilities : undefined,
      };
      const first = await client.agent.approveCapability(body);
      const options = first.error ? webauthnOptions(first.error) : undefined;
      if (!options) return first;
      if (!authenticateWithPasskey) {
        return { data: null, error: { ...first.error!, message: text.passkeyNeeded } };
      }
      const webauthn_response = await authenticateWithPasskey(options);
      return client.agent.approveCapability({ ...body, webauthn_response });
    },
    {
      invalidates: [agentKeys.all()],
      onSuccess: (_data, decision) => setDone(decision.approve ? "approved" : "denied"),
    },
  );

  if (done) return <Done approved={done === "approved"} className={className} />;
  if (agent.isPending || catalog.isPending) return <Skeleton className="h-72 w-full max-w-md" />;
  // An agent nobody has claimed yet can't be read: allowing it with its code claims it.
  if (
    agent.error &&
    userCode &&
    agent.error instanceof AuthClientError &&
    agent.error.status === 404
  ) {
    return (
      <AuthCard
        className={className}
        description={text.newAgentDescription}
        title={text.newAgentTitle}
      >
        <div className="flex flex-col items-center gap-1 py-2">
          <BotIcon aria-hidden="true" className="size-10 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">{text.code}</span>
          <code className="font-mono text-2xl font-semibold tracking-widest">{userCode}</code>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button
            disabled={answer.isPending}
            onClick={() => answer.mutate({ approve: false, capabilities: [] })}
            variant="outline"
          >
            {text.deny}
          </Button>
          <Button
            aria-busy={answer.isPending || undefined}
            disabled={answer.isPending}
            onClick={() => answer.mutate({ approve: true })}
          >
            {answer.isPending && <Spinner data-icon="inline-start" />}
            {text.allowAgent}
          </Button>
        </div>
      </AuthCard>
    );
  }
  if (agent.error || !agent.data) {
    return (
      <AuthCard
        className={className}
        description={errorMessage(agent.error, localization)}
        title={text.approvalTitle}
      />
    );
  }
  const grants = parseGrants(agent.data, catalog.data ?? new Map());
  const pending = grants.filter((grant) => grant.status === "pending");
  const chosen = pending
    .map((grant) => grant.capability)
    .filter((capability) => !unchecked.includes(capability));
  return (
    <AuthCard
      className={className}
      description={pending.length ? text.approvalDescription : text.nothingPending}
      title={text.approvalTitle}
    >
      <div className="flex items-center gap-3">
        <BotIcon aria-hidden="true" className="size-8 shrink-0 text-muted-foreground" />
        <span className="grid">
          <span className="font-medium">{agent.data.name}</span>
          <span className="text-xs text-muted-foreground">
            {agent.data.mode === "autonomous" ? text.autonomous : text.delegated}
          </span>
        </span>
      </div>
      {pending.length > 0 && (
        <>
          <fieldset className="grid gap-3">
            <legend className="mb-2 text-sm font-medium">{text.requested}</legend>
            {pending.map((grant) => (
              <label className="flex items-start gap-3 text-sm" key={grant.capability}>
                <Checkbox
                  checked={!unchecked.includes(grant.capability)}
                  className="mt-0.5"
                  onCheckedChange={(checked) =>
                    setUnchecked(
                      checked
                        ? unchecked.filter((one) => one !== grant.capability)
                        : [...unchecked, grant.capability],
                    )
                  }
                />
                <span className="grid flex-1 gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{grant.description ?? grant.capability}</span>
                    <StrengthBadge strength={grant.approvalStrength} />
                  </span>
                  <code className="font-mono text-xs text-muted-foreground">
                    {grant.capability}
                  </code>
                  {grant.reason && (
                    <span className="text-muted-foreground">
                      {format(text.reason, { reason: grant.reason })}
                    </span>
                  )}
                  {grant.constraints && (
                    <span className="text-muted-foreground">
                      {format(text.limits, { limits: describeLimits(grant.constraints) })}
                    </span>
                  )}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="grid grid-cols-2 gap-2">
            <Button
              disabled={answer.isPending}
              onClick={() => answer.mutate({ approve: false, capabilities: [] })}
              variant="outline"
            >
              {text.deny}
            </Button>
            <Button
              aria-busy={answer.isPending || undefined}
              disabled={answer.isPending || chosen.length === 0}
              onClick={() => answer.mutate({ approve: true, capabilities: chosen })}
            >
              {answer.isPending && <Spinner data-icon="inline-start" />}
              {text.allow}
            </Button>
          </div>
        </>
      )}
    </AuthCard>
  );
}

/**
 * Where an agent sends its user, with `?agent_id=` and `?code=`: sign in first, then allow
 * some or all of what it asks, or deny it. Point the server's `deviceAuthorizationPage` here.
 */
export function AgentApproval({
  client,
  authenticateWithPasskey,
  className,
}: {
  client: AgentAuthClient;
  authenticateWithPasskey?: AuthenticateWithPasskey;
  className?: string;
}) {
  const text = useText();
  const paths = useAuthPaths();
  const session = useSession();
  const agentId = useSearchParam("agent_id");
  const code = useSearchParam("code") ?? undefined;
  if (session.isPending) return <Skeleton className="h-72 w-full max-w-md" />;
  if (!session.data) {
    const query = new URLSearchParams();
    if (agentId) query.set("agent_id", agentId);
    if (code) query.set("code", code);
    const here = `${paths.view(AGENT_VIEW)}?${query}`;
    return <RouterRedirect href={`${paths.signIn}?${new URLSearchParams({ redirect: here })}`} />;
  }
  if (!agentId) {
    return (
      <AuthCard className={className} description={text.missingAgent} title={text.approvalTitle} />
    );
  }
  return (
    <Approval
      agentId={agentId}
      authenticateWithPasskey={authenticateWithPasskey}
      className={className}
      client={client}
      key={agentId}
      userCode={code}
    />
  );
}

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

function GrantRow({
  client,
  agent,
  grant,
}: {
  client: AgentAuthClient;
  agent: AgentRecord;
  grant: AgentGrant;
}) {
  const text = useText();
  const revoke = useAuthMutation(
    () =>
      client.agent.revokeCapability({ agent_id: agent.agent_id, capabilities: [grant.capability] }),
    { invalidates: [agentKeys.all()], toastErrors: false },
  );
  const names = { capability: grant.description ?? grant.capability, agent: agent.name };
  return (
    <li className="flex items-center gap-2 py-1.5 text-sm">
      <span className="flex-1">{names.capability}</span>
      <Badge variant={grant.status === "active" ? "secondary" : "outline"}>
        {text[grant.status]}
      </Badge>
      {grant.status === "active" && (
        <ConfirmDialog
          confirm={text.revoke}
          description={format(text.revokeDescription, names)}
          onConfirm={() => revoke.mutateAsync()}
          onConfirmed={() => toast.success(format(text.revokedToast, names))}
          title={format(text.revokeTitle, names)}
          trigger={
            <Button aria-label={format(text.revokeCapability, names)} size="sm" variant="ghost">
              {text.revoke}
            </Button>
          }
        />
      )}
    </li>
  );
}

/** The agents with access to the user's account, each with what it may do, to revoke. */
export function AgentsCard({ client }: { client: AgentAuthClient }) {
  const text = useText();
  const catalog = useCatalog(client);
  const agents = useQuery({
    queryKey: agentKeys.agents(),
    queryFn: async () => (await unwrap(client.agent.list({ query: { limit: 100 } }))).agents,
  });
  return (
    <SettingsCard description={text.description} title={text.title}>
      {agents.isPending || catalog.isPending ? (
        <Skeleton className="h-16" />
      ) : agents.data?.length ? (
        <ul aria-label={text.title} className="divide-y">
          {agents.data.map((agent) => (
            <li className="grid gap-2 py-3" key={agent.agent_id}>
              <span className="flex items-center gap-3">
                <BotIcon aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
                <span className="grid flex-1">
                  <span className="font-medium">{agent.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {[
                      format(text.host, { host: agent.host_name }),
                      agent.mode === "autonomous" ? text.autonomous : text.delegated,
                      agent.last_used_at
                        ? format(text.lastUsed, {
                            date: dateFormat.format(new Date(agent.last_used_at)),
                          })
                        : text.neverUsed,
                    ].join(" · ")}
                  </span>
                </span>
              </span>
              <ul aria-label={agent.name} className="ms-8">
                {parseGrants(agent, catalog.data ?? new Map()).map((grant) => (
                  <GrantRow agent={agent} client={client} grant={grant} key={grant.capability} />
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{text.empty}</p>
      )}
    </SettingsCard>
  );
}

/**
 * Agents, for @better-auth/agent-auth: an `agent` view where an AI agent's user allows or
 * denies what it asks (with a passkey for `webauthn` capabilities, given
 * `authenticateWithPasskey`), and an Agents card on the security tab to revoke what agents
 * may do. Pass the client created with `agentAuthClient()` from @better-auth/agent-auth/client.
 */
export function agentAuthPlugin(
  client: AgentAuthClient,
  options: { authenticateWithPasskey?: AuthenticateWithPasskey } = {},
) {
  return defineAuthPlugin({
    id: "agent-auth",
    views: {
      [AGENT_VIEW]: ({ className }) => (
        <AgentApproval
          authenticateWithPasskey={options.authenticateWithPasskey}
          className={className}
          client={client}
        />
      ),
    },
    settings: [{ tab: "security", component: () => <AgentsCard client={client} /> }],
  });
}
