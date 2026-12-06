import { createFileRoute } from "@tanstack/react-router";

import { auth, ensureDatabase } from "#features/auth/auth.server";

async function handle({ request }: { request: Request }) {
  await ensureDatabase();
  return auth.handler(request);
}

/** better-auth's endpoints, where `createAuthClient()` sends its calls. */
export const Route = createFileRoute("/api/auth/$")({
  server: { handlers: { GET: handle, POST: handle } },
});
