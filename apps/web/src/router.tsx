import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";

import { routeTree } from "./routeTree.gen";

export function getRouter() {
  // One per request on the server, so one user's data never reaches another's page.
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // TanStack Query's default of 3 retries, except for a refused or signed-out request
        // (an auth call's 401 or 403), which won't succeed on retry.
        retry: (failures, error) => {
          const status = "status" in error ? error.status : undefined;
          return status !== 401 && status !== 403 && failures < 3;
        },
      },
    },
  });
  return createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    // Let TanStack Query decide when data is stale.
    defaultPreloadStaleTime: 0,
    Wrap: ({ children }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    ),
  });
}

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
