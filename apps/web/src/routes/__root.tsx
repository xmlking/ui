import type { QueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import {
  createRootRouteWithContext,
  HeadContent,
  Link,
  Outlet,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { ImpersonationBanner } from "@xmlking/ui/components/auth/admin/admin";
import { UserButton } from "@xmlking/ui/components/auth/user-button";
import { AuthProvider } from "@xmlking/ui/lib/auth/auth-provider";
import { useSession } from "@xmlking/ui/lib/auth/queries";
import type * as React from "react";

import { getAuthConfig } from "#features/auth/auth.functions";
import { TurnstileWidget } from "#features/captcha/turnstile";
import { authClient, authPlugins } from "#lib/auth-client";
import appCss from "#styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "xmlking/ui example" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
  }),
  loader: () => getAuthConfig(),
  shellComponent: RootDocument,
  component: RootLayout,
});

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="antialiased">
        {children}
        <Scripts />
      </body>
    </html>
  );
}

const navLink =
  "rounded-md px-2 py-1 text-sm text-muted-foreground hover:text-foreground data-[status=active]:font-medium data-[status=active]:text-foreground";

function Header() {
  const session = useSession();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // One "Auth" item for every auth and settings page, wherever it points right now.
  const authActive = pathname.startsWith("/auth/") || pathname.startsWith("/settings/");
  const authLink = cn(navLink, authActive && "font-medium text-foreground");
  return (
    <header className="border-b">
      <nav className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-2">
        <Link className="me-4 font-semibold" to="/">
          xmlking/ui
        </Link>
        <Link activeOptions={{ exact: true }} className={navLink} to="/">
          Overview
        </Link>
        <Link className={navLink} to="/form">
          Form
        </Link>
        {session.data ? (
          <Link className={authLink} params={{ tab: "account" }} to="/settings/$tab">
            Auth
          </Link>
        ) : (
          <Link className={authLink} params={{ view: "sign-in" }} to="/auth/$view">
            Auth
          </Link>
        )}
        <Link className={navLink} to="/mail">
          Mailbox <span className="ms-1 rounded bg-muted px-1 font-mono text-[10px]">dev</span>
        </Link>
        <UserButton className="ms-auto" size="icon" />
      </nav>
    </header>
  );
}

function RootLayout() {
  const { socialProviders } = Route.useLoaderData();
  return (
    <AuthProvider
      captcha={{ widget: TurnstileWidget }}
      client={authClient}
      deleteUser
      emailAndPassword={{ rememberMe: true, strengthMeter: true }}
      plugins={authPlugins}
      socialProviders={socialProviders}
    >
      <ImpersonationBanner client={authClient} />
      <Header />
      <Outlet />
    </AuthProvider>
  );
}
