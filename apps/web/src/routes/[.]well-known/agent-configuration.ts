import { createFileRoute } from "@tanstack/react-router";

import { auth, ensureDatabase } from "#features/auth/auth.server";

/** Agent Auth's discovery document, where agents find this provider and its capabilities. */
export const Route = createFileRoute("/.well-known/agent-configuration")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        await ensureDatabase();
        return auth.api.getAgentConfiguration({ headers: request.headers, asResponse: true });
      },
    },
  },
});
