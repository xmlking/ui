import type { AuthCall, AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

/** An agent as the plugin answers it, in the protocol's snake_case. Grants are loosely typed. */
export type AgentRecord = {
  agent_id: string;
  name: string;
  status: string;
  mode: string;
  host_id: string;
  agent_capability_grants: Record<string, unknown>[];
  created_at: Date;
  last_used_at: Date | null;
  expires_at: Date | null;
};

/** A better-auth client with `agentAuthClient()` from @better-auth/agent-auth/client. */
export type AgentAuthClient = AuthClient & {
  agent: {
    list: AuthCall<
      { query?: { limit?: number; offset?: number } } | undefined,
      { agents: (AgentRecord & { host_name: string })[] }
    >;
    get: AuthCall<{ query: { agent_id: string } }, AgentRecord>;
    /** With `webauthn_response`, the answer to a `webauthn_required` error's options. */
    approveCapability: AuthCall<{
      agent_id?: string;
      user_code?: string;
      action: "approve" | "deny";
      capabilities?: string[];
      webauthn_response?: Record<string, unknown>;
    }>;
    revokeCapability: AuthCall<{ agent_id: string; capabilities: string[] }>;
  };
  capability: {
    list: AuthCall<
      { query?: { limit?: number } } | undefined,
      { capabilities: Record<string, unknown>[] }
    >;
  };
};
