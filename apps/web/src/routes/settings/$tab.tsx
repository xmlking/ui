import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { SettingsView } from "@xmlking/ui/components/auth/settings/settings-view";

import { getSession } from "#features/auth/auth.functions";

export const Route = createFileRoute("/settings/$tab")({
  // Runs on the server for the first page load, so a signed-out visitor never sees settings.
  beforeLoad: async ({ location }) => {
    const session = await getSession();
    if (!session) {
      throw redirect({
        to: "/auth/$view",
        params: { view: "sign-in" },
        search: { redirect: location.href },
      });
    }
  },
  component: SettingsPage,
  notFoundComponent: NotFound,
});

function SettingsPage() {
  const { tab } = Route.useParams();
  return (
    <main className="mx-auto flex max-w-2xl justify-center px-4 py-10">
      <SettingsView tab={tab} />
    </main>
  );
}

function NotFound() {
  return (
    <main className="flex flex-col items-center gap-2 p-10 text-center">
      <h1 className="text-xl font-semibold">No such settings page</h1>
      <Link
        className="text-sm underline underline-offset-4"
        params={{ tab: "account" }}
        to="/settings/$tab"
      >
        Go to account settings
      </Link>
    </main>
  );
}
