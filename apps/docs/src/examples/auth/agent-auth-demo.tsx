import { agentAuthPlugin } from "@xmlking/ui/components/auth/agent-auth/agent-auth";
import { AuthDemo } from "@xmlking/ui/testing/auth-demo";

const ada = { name: "Ada Lovelace", email: "ada@example.com", password: "analytical-engine" };

/**
 * An agent asks to read Ada's notes and send email for her. Allow some or all of it, then
 * open Settings, Security from the user menu to revoke what it may do.
 */
export default function AgentAuthDemo() {
  return (
    <AuthDemo
      fake={{
        users: [ada],
        signedInAs: ada.email,
        capabilities: [
          { name: "read_notes", description: "Read your notes" },
          { name: "send_email", description: "Send email as you" },
        ],
        agents: [
          {
            id: "research-assistant",
            name: "Research assistant",
            owner: ada.email,
            host: "Claude Desktop",
            grants: [
              { capability: "read_notes", status: "pending", reason: "To summarize them" },
              { capability: "send_email", status: "pending" },
            ],
          },
        ],
      }}
      path="/auth/agent?agent_id=research-assistant&code=ABCD-1234"
      plugins={(client) => [agentAuthPlugin(client)]}
    />
  );
}
