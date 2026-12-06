import { createFileRoute } from "@tanstack/react-router";

import { LaunchForm } from "#features/launch/launch-form";

export const Route = createFileRoute("/form")({
  component: Home,
});

function Home() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10">
      <header className="space-y-2">
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          xmlking/ui · example
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">Launch a project</h1>
        <p className="max-w-2xl text-muted-foreground">
          Every field from <code>xmlking/ui/form-fields</code> in one TanStack Start form: a Zod
          schema, a server function that checks the slug, sections split with <code>withForm</code>,
          and a live price estimate from <code>form.Subscribe</code>.
        </p>
      </header>
      <LaunchForm />
    </main>
  );
}
