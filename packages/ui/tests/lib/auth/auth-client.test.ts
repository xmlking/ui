import { createAuthClient } from "better-auth/react";
import { expect, test } from "vite-plus/test";

import type { AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";

test("a real better-auth client satisfies AuthClient", () => {
  // The assignment is the test: it fails to typecheck if the contract drifts from better-auth.
  const client: AuthClient = createAuthClient({ baseURL: "http://localhost:3000" });
  expect(typeof client.signIn.email).toBe("function");
  expect(typeof client.listSessions).toBe("function");
});
