import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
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
import type { AuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";
import { authKeys, useSession } from "@/registry/ui-sdk/lib/auth/queries";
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

const SUBJECTS: Record<FakeAuthClient["outbox"][number]["kind"], string> = {
  verification: "Verify your email",
  "reset-password": "Reset your password",
  "change-email": "Confirm your new email",
  "magic-link": "Your sign-in link",
  "sign-in-otp": "Your sign-in code",
  "two-factor-otp": "Your two-factor code",
  "verification-otp": "Your verification code",
  "reset-password-otp": "Your password reset code",
  "change-email-otp": "Your email change code",
  "organization-invitation": "You're invited to an organization",
  "delete-account": "Confirm deleting your account",
};

function Inbox({ client }: { client: FakeAuthClient }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [, refresh] = React.useState(0);
  React.useEffect(() => {
    // The fake's outbox is a plain array; look at it again now and then.
    const timer = setInterval(() => refresh((count) => count + 1), 500);
    return () => clearInterval(timer);
  }, []);

  const open = async (mail: FakeAuthClient["outbox"][number]) => {
    if (mail.kind === "reset-password") {
      await navigate({ href: `/auth/reset-password?token=${mail.token}` });
    } else if (mail.kind === "magic-link") {
      client.openMagicLink(mail.token);
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
      await navigate({ href: "/" });
    } else if (mail.kind === "organization-invitation") {
      await navigate({ href: `/auth/accept-invitation?id=${mail.token}` });
    } else if (mail.kind === "delete-account") {
      client.openDeleteLink(mail.token);
      await queryClient.invalidateQueries({ queryKey: authKeys.all });
      await navigate({ href: "/auth/sign-in" });
    } else if (mail.kind === "verification") {
      client.verifyEmail(mail.to);
      await navigate({ href: "/auth/sign-in" });
    }
  };
  // Codes are read, not clicked.
  const isCode = (mail: FakeAuthClient["outbox"][number]) => mail.kind.endsWith("-otp");

  if (client.outbox.length === 0) return null;
  return (
    <div className="flex flex-col gap-1 rounded-md border border-dashed p-2 text-xs">
      <span className="text-muted-foreground">Inbox</span>
      {client.outbox.toReversed().map((mail) => (
        <Button
          className="justify-start"
          disabled={mail.kind === "change-email"}
          key={mail.token}
          onClick={() => (isCode(mail) ? undefined : void open(mail))}
          size="sm"
          variant="ghost"
        >
          <MailIcon data-icon="inline-start" />
          {SUBJECTS[mail.kind]}
          {isCode(mail) && <span className="font-mono font-semibold">{mail.token}</span>} ·{" "}
          {mail.to}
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

// The router is made once; the demo's props reach its root route through context, so a
// change, like a new theme, still gets to AuthProvider.
const DemoConfig = React.createContext<Partial<Omit<AuthConfig, "client" | "plugins">>>({});

function DemoProvider({
  client,
  plugins,
  children,
}: {
  client: FakeAuthClient;
  plugins: AuthPlugin[] | undefined;
  children: React.ReactNode;
}) {
  const config = React.use(DemoConfig);
  return (
    <AuthProvider client={client} plugins={plugins} {...config}>
      {children}
    </AuthProvider>
  );
}

export function AuthDemo({
  path,
  fake,
  plugins,
  home,
  header,
  ...config
}: Partial<Omit<AuthConfig, "client" | "plugins">> & {
  path: string;
  fake?: FakeAuthOptions;
  /** What signed-in users land on, instead of the default UserButton page. */
  home?: React.ReactNode;
  /** The plugins, made from the demo's fake client. */
  plugins?: (client: FakeAuthClient) => AuthPlugin[];
  /** Above the address bar, like an app's banner, made from the demo's fake client. */
  header?: (client: FakeAuthClient) => React.ReactNode;
}) {
  const [{ queryClient, router }] = React.useState(() => {
    const client = createFakeAuthClient({ latency: 400, ...fake });
    const made = plugins?.(client);
    const rootRoute = createRootRoute({
      component: () => (
        <DemoProvider client={client} plugins={made}>
          <div className="flex w-full max-w-2xl flex-col gap-4">
            {header?.(client)}
            <AddressBar />
            <div className="flex justify-center">
              <Outlet />
            </div>
            <Inbox client={client} />
          </div>
        </DemoProvider>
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
      createRoute({
        getParentRoute: () => rootRoute,
        path: "$",
        component: home === undefined ? Home : () => home,
      }),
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
      <DemoConfig value={config}>
        <RouterProvider router={router} />
      </DemoConfig>
    </QueryClientProvider>
  );
}
