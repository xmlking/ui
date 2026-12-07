import { createFileRoute } from "@tanstack/react-router";

import { AgentDemo } from "#features/agent/agent-demo";

export const Route = createFileRoute("/agent-demo")({
  component: () => (
    <main className="mx-auto flex max-w-2xl flex-col items-center gap-6 px-4 py-10">
      <AgentDemo />
    </main>
  ),
});
