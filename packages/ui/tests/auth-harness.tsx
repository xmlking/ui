import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  Outlet,
  RouterProvider,
  useParams,
} from "@tanstack/react-router";
import { toast } from "@ui-sdk/react/toast";
import type * as React from "react";
import { onTestFinished } from "vite-plus/test";
import { render } from "vitest-browser-react";

import { AuthView } from "@/registry/ui-sdk/components/auth/auth-view";
import { SettingsView } from "@/registry/ui-sdk/components/auth/settings/settings-view";
import { type AuthConfig, AuthProvider } from "@/registry/ui-sdk/lib/auth/auth-provider";
import {
  createFakeAuthClient,
  type FakeAuthClient,
  type FakeAuthOptions,
} from "@/registry/ui-sdk/testing/fake-auth-client";

/**
 * Renders `ui` the way an app does: inside a router (in memory, at `path`), a QueryClient and
 * an AuthProvider over a fake better-auth client. `/auth/$view` renders `<AuthView>`, so a
 * spec can start at `/auth/sign-in` and follow the views from there; `/settings/$tab` renders
 * `<SettingsView>`.
 */
export async function renderWithAuth(
  ui: React.ReactNode,
  {
    path = "/",
    fake,
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
    ...config
  }: Partial<Omit<AuthConfig, "client">> & {
    path?: string;
    fake?: FakeAuthOptions | FakeAuthClient;
    /** Defaults to one that doesn't retry; pass your own to test retry behavior. */
    queryClient?: QueryClient;
    toaster?: boolean;
  } = {},
) {
  const client = fake && "outbox" in fake ? fake : createFakeAuthClient(fake);

  const rootRoute = createRootRoute({
    component: () => (
      <AuthProvider client={client} {...config}>
        {ui}
        <Outlet />
      </AuthProvider>
    ),
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: "auth/$view",
        notFoundComponent: () => <p>Not Found</p>,
        component: function View() {
          return <AuthView view={useParams({ strict: false }).view ?? ""} />;
        },
      }),
      createRoute({
        getParentRoute: () => rootRoute,
        path: "settings/$tab",
        component: function Settings() {
          return <SettingsView tab={useParams({ strict: false }).tab ?? ""} />;
        },
        notFoundComponent: () => <p>Not Found</p>,
      }),
      createRoute({ getParentRoute: () => rootRoute, path: "$", component: () => null }),
    ]),
    history: createMemoryHistory({ initialEntries: [path] }),
    defaultPreloadStaleTime: 0,
  });

  // toast() feeds one queue for the whole page: clear it so toasts don't leak between tests.
  onTestFinished(() => {
    toast.dismiss();
    sessionStorage.clear();
  });

  const screen = await render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return {
    screen,
    client,
    queryClient,
    router,
    pathname: () => router.state.location.pathname,
    search: () => router.state.location.searchStr,
  };
}
