import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useNavigate,
  useParams,
  useRouterState,
} from "@tanstack/react-router";
import { MailIcon } from "lucide-react";
import * as React from "react";

import { Button } from "@/registry/ui-sdk/components/ui/button";

import { AuthView } from "@/registry/ui-sdk/components/auth/auth-view";
import { SettingsView } from "@/registry/ui-sdk/components/auth/settings/settings-view";
import { UserButton } from "@/registry/ui-sdk/components/auth/user-button";
import { type AuthConfig, AuthProvider } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { useSession } from "@/registry/ui-sdk/lib/auth/queries";
import {
  createFakeAuthClient,
  type FakeAuthClient,
  type FakeAuthOptions,
} from "@/registry/ui-sdk/testing/fake-auth-client";

/**
 * A docs demo of the auth views: an in-memory router at `path` with `/auth/$view`, a
 * QueryClient and an AuthProvider over a fake client. Signing in lands on a page with the
 * UserButton; the inbox shows the emails the fake "sent". Not part of the registry.
 */

function AddressBar() {
  const href = useRouterState({ select: (state) => state.location.href });
  return (
    <div className="truncate rounded-md bg-muted px-3 py-1.5 font-mono text-xs text-muted-foreground">
      {href}
    </div>
  );
}

function Inbox({ client }: { client: FakeAuthClient }) {
  const navigate = useNavigate();
  const [, refresh] = React.useState(0);
  React.useEffect(() => {
    // The fake's outbox is a plain array; look at it again now and then.
    const timer = setInterval(() => refresh((count) => count + 1), 500);
    return () => clearInterval(timer);
  }, []);

  const open = (mail: FakeAuthClient["outbox"][number]) => {
    if (mail.kind === "reset-password") {
      void navigate({ href: `/auth/reset-password?token=${mail.token}` });
      return;
    }
    client.verifyEmail(mail.to);
    void navigate({ href: "/auth/sign-in" });
  };

  if (client.outbox.length === 0) return null;
  return (
    <div className="flex flex-col gap-1 rounded-md border border-dashed p-2 text-xs">
      <span className="text-muted-foreground">Inbox</span>
      {client.outbox.toReversed().map((mail) => (
        <Button
          className="justify-start"
          key={mail.token}
          onClick={() => open(mail)}
          size="sm"
          variant="ghost"
        >
          <MailIcon data-icon="inline-start" />
          {mail.kind === "reset-password" ? "Reset your password" : "Verify your email"} · {mail.to}
        </Button>
      ))}
    </div>
  );
}

function Home() {
  const session = useSession();
  return (
    <div className="flex w-full max-w-sm flex-col items-center gap-4">
      <UserButton className="w-full" />
      <p className="text-sm text-muted-foreground">
        {session.data ? "Signed in. Open the menu to sign out." : "Signed out."}
      </p>
    </div>
  );
}

const subscribe = () => () => {};

export function AuthDemo({
  path,
  fake,
  ...config
}: Partial<Omit<AuthConfig, "client">> & { path: string; fake?: FakeAuthOptions }) {
  const [{ queryClient, router }] = React.useState(() => {
    const client = createFakeAuthClient({ latency: 400, ...fake });
    const rootRoute = createRootRoute({
      component: () => (
        <AuthProvider client={client} {...config}>
          <div className="flex w-full max-w-2xl flex-col gap-4">
            <AddressBar />
            <div className="flex justify-center">
              <Outlet />
            </div>
            <Inbox client={client} />
          </div>
        </AuthProvider>
      ),
    });
    const routeTree = rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "auth/$view",
        component: function View() {
          return <AuthView view={useParams({ strict: false }).view ?? ""} />;
        },
        notFoundComponent: () => <p className="text-sm">No such view.</p>,
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "settings/$tab",
        component: function Settings() {
          return <SettingsView tab={useParams({ strict: false }).tab ?? ""} />;
        },
        notFoundComponent: () => <p className="text-sm">No such tab.</p>,
      }),
      createRoute({ getParentRoute: () => rootRoute, path: "$", component: Home }),
    ]);
    return {
      queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }),
      router: createRouter({
        routeTree,
        history: createMemoryHistory({ initialEntries: [path] }),
        defaultPreloadStaleTime: 0,
      }),
    };
  });
  // The docs render demos on the server too, where a memory router hasn't loaded yet; mount
  // it after hydration so both renders match.
  const hydrated = React.useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  if (!hydrated) return <div className="h-96 w-full max-w-2xl" />;
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
