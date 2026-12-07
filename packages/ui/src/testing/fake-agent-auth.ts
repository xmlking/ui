import type {
  AgentAuthClient,
  AgentRecord,
} from "@/registry/ui-sdk/components/auth/agent-auth/agent-auth-client";
import type { AuthErrorShape, AuthResult, User } from "@/registry/ui-sdk/lib/auth/auth-client";

/** A capability the provider offers; `webauthn` ones need a passkey to approve. */
export type FakeCapability = {
  name: string;
  description: string;
  approvalStrength?: "none" | "session" | "webauthn";
};

/** An agent with access to, or asking for, some of a user's capabilities. */
export type FakeAgentSeed = {
  /** A fixed agent id, for a link to the approval view, like in a docs demo. */
  id?: string;
  name: string;
  /** The seeded user's email it acts for. Without one, it's waiting to be claimed with `userCode`. */
  owner?: string;
  userCode?: string;
  host?: string;
  mode?: "delegated" | "autonomous";
  grants: {
    capability: string;
    status?: "active" | "pending" | "denied" | "revoked";
    reason?: string;
  }[];
};

type Context = {
  call<T>(run: () => AuthResult<T>): Promise<AuthResult<T>>;
  me(): { user: User } | undefined;
  userByEmail(email: string): User | undefined;
};

const ok = <T>(data: T): AuthResult<T> => ({ data, error: null });
// The plugin's errors carry `error` and `message`, like OAuth's.
const fail = (status: number, error: string, extra: object = {}): AuthResult<never> => ({
  data: null,
  error: { status, statusText: String(status), error, message: error, ...extra } as AuthErrorShape,
});

/** The agent-auth plugin's user side: list agents, approve or deny what they ask, revoke grants. */
export function createFakeAgentAuth(
  context: Context,
  seeds: FakeAgentSeed[] = [],
  capabilities: FakeCapability[] = [],
) {
  const agents = seeds.map((seed) => ({
    agent_id: seed.id ?? crypto.randomUUID(),
    name: seed.name,
    status: seed.grants.some((grant) => (grant.status ?? "active") === "active")
      ? "active"
      : "pending",
    mode: seed.mode ?? "delegated",
    host_id: crypto.randomUUID(),
    host_name: seed.host ?? "Unknown host",
    userId: seed.owner ? context.userByEmail(seed.owner)?.id : undefined,
    userCode: seed.userCode,
    agent_capability_grants: seed.grants.map((grant) => ({
      capability: grant.capability,
      status: grant.status ?? "active",
      reason: grant.reason,
    })) as Record<string, unknown>[],
    created_at: new Date(),
    last_used_at: null,
    expires_at: null,
  }));

  const strip = ({ userId: _userId, userCode: _code, ...agent }: (typeof agents)[number]) => ({
    ...agent,
    agent_capability_grants: agent.agent_capability_grants.map((grant) => ({ ...grant })),
  });

  function mine<T>(
    agentId: string | undefined,
    run: (agent: (typeof agents)[number]) => AuthResult<T>,
  ) {
    return context.call(() => {
      const me = context.me();
      if (!me) return fail(401, "unauthorized");
      const agent = agents.find((a) => a.agent_id === agentId && a.userId === me.user.id);
      return agent ? run(agent) : fail(404, "agent_not_found");
    });
  }

  const strength = (name: string) =>
    capabilities.find((capability) => capability.name === name)?.approvalStrength ?? "session";

  const api: Pick<AgentAuthClient, "agent" | "capability"> = {
    agent: {
      list: () =>
        context.call(() => {
          const me = context.me();
          if (!me) return fail(401, "unauthorized");
          return ok({
            agents: agents.filter((a) => a.userId === me.user.id).map((a) => strip(a)),
          });
        }),
      get: ({ query }) => mine(query.agent_id, (agent) => ok(strip(agent) as AgentRecord)),
      approveCapability: ({
        agent_id,
        user_code,
        action,
        capabilities: chosen,
        webauthn_response,
      }) => {
        // Like the plugin: a code claims an agent nobody has yet, for the signed-in user.
        const unclaimed = agents.find((a) => a.agent_id === agent_id && !a.userId);
        const me = context.me();
        if (unclaimed && me) {
          if (!user_code || user_code !== unclaimed.userCode) {
            return context.call(() => fail(400, "invalid_user_code"));
          }
          unclaimed.userId = me.user.id;
        }
        return mine(agent_id, (agent) => {
          const pending = agent.agent_capability_grants.filter((g) => g.status === "pending");
          if (pending.length === 0) return fail(400, "no_pending_capabilities");
          const approved =
            action === "approve"
              ? pending.filter((g) => !chosen || chosen.includes(String(g.capability)))
              : [];
          if (
            approved.some((g) => strength(String(g.capability)) === "webauthn") &&
            !webauthn_response
          ) {
            return fail(403, "webauthn_required", {
              webauthn_options: { challenge: "fake-challenge" },
            });
          }
          for (const grant of pending)
            grant.status = approved.includes(grant) ? "active" : "denied";
          if (approved.length) agent.status = "active";
          return ok({ status: action === "approve" ? "approved" : "denied" });
        });
      },
      revokeCapability: ({ agent_id, capabilities: revoked }) =>
        mine(agent_id, (agent) => {
          for (const grant of agent.agent_capability_grants) {
            if (revoked.includes(String(grant.capability))) grant.status = "revoked";
          }
          return ok({ agent_id, revoked });
        }),
    },
    capability: {
      list: () =>
        context.call(() =>
          ok({
            capabilities: capabilities.map((capability) => ({
              name: capability.name,
              description: capability.description,
              approval_strength: capability.approvalStrength ?? "session",
            })),
          }),
        ),
    },
  };

  return {
    api,
    agentIdOf: (name: string) => agents.find((agent) => agent.name === name)?.agent_id,
    grantsOf: (name: string) =>
      Object.fromEntries(
        (agents.find((agent) => agent.name === name)?.agent_capability_grants ?? []).map((g) => [
          String(g.capability),
          String(g.status),
        ]),
      ),
  };
}
