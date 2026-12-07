import { cn } from "cn";
import { Link, type LinkProps } from "@tanstack/react-router";
import { Badge } from "@xmlking/ui/components/ui/badge";
import { buttonVariants } from "@xmlking/ui/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@xmlking/ui/components/ui/card";
import { isGuest } from "@xmlking/ui/lib/auth/auth-client";
import { useSession } from "@xmlking/ui/lib/auth/queries";
import {
  BotIcon,
  Building2Icon,
  FingerprintIcon,
  KeyRoundIcon,
  ShieldIcon,
  TextCursorInputIcon,
  TvIcon,
  UserPlusIcon,
  UserRoundIcon,
} from "lucide-react";
import type * as React from "react";

type Tour = {
  title: string;
  icon: React.ReactNode;
  description: string;
  /** What to try there. */
  hint: string;
  link: LinkProps;
};

const tours: Tour[] = [
  {
    title: "Form fields",
    icon: <TextCursorInputIcon />,
    description: "Every field from the form suite in one TanStack Form, with a Zod schema.",
    hint: "Submit it empty, then try the slug “acme”: the server says it's taken.",
    link: { to: "/form" },
  },
  {
    title: "Sign up",
    icon: <UserPlusIcon />,
    description: "Name, email, a username checked as you type, and a password.",
    hint: "The verification email lands in the Mailbox.",
    link: { to: "/auth/$view", params: { view: "sign-up" } },
  },
  {
    title: "Sign in",
    icon: <KeyRoundIcon />,
    description:
      "A username or an email with a password, a passkey, an emailed link or code, or as a guest.",
    hint: "Sign-in and forgot-password codes land in the Mailbox. Turn on two-factor to see its step.",
    link: { to: "/auth/$view", params: { view: "sign-in" } },
  },
  {
    title: "Account settings",
    icon: <UserRoundIcon />,
    description: "Avatar, name, email, username, profile, appearance, and deleting the account.",
    hint: "Signed out? You'll sign in first and come back.",
    link: { to: "/settings/$tab", params: { tab: "account" } },
  },
  {
    title: "Security settings",
    icon: <FingerprintIcon />,
    description: "Password, devices, passkeys, two-factor, API keys and the agents you've allowed.",
    hint: "Sign in from a second browser to see two sessions.",
    link: { to: "/settings/$tab", params: { tab: "security" } },
  },
  {
    title: "Organizations",
    icon: <Building2Icon />,
    description: "Members and roles, invitations, teams, custom roles and organization API keys.",
    hint: "Only admins create them: add your email to ADMIN_EMAILS in .env.",
    link: { to: "/settings/$tab", params: { tab: "organizations" } },
  },
  {
    title: "Admin",
    icon: <ShieldIcon />,
    description: "Every user and organization: roles, bans, passwords, and signing in as them.",
    hint: "Only for admins: add your email to ADMIN_EMAILS in .env, then sign in again.",
    link: { to: "/settings/$tab", params: { tab: "admin" } },
  },
  {
    title: "Device sign in",
    icon: <TvIcon />,
    description: "A pretend TV shows a code; enter it and approve the TV.",
    hint: "Open the code's link in a new tab, or scan it with your phone.",
    link: { to: "/device-sign-in" },
  },
  {
    title: "AI agents",
    icon: <BotIcon />,
    description: "A pretend agent registers and asks for access; allow it, then revoke it.",
    hint: "Its access shows on Settings, Security, under Agents.",
    link: { to: "/agent-demo" },
  },
];

const files = [
  ["src/features/auth/auth.server.ts", "Better Auth on SQLite, with every plugin"],
  ["src/lib/auth-client.ts", "the client, and the auth plugins made from it"],
  ["src/routes/__root.tsx", "AuthProvider, and the header with its Auth link"],
  ["src/routes/auth/$view.tsx", "every auth view, from one route"],
  ["src/features/device/device-sign-in.tsx", "a pretend TV, for device sign in"],
  [
    "src/features/agent/pretend-agent.tsx",
    "a pretend AI agent, registering with a signed host key",
  ],
  ["src/features/captcha/turnstile.tsx", "Cloudflare Turnstile, without a package"],
  ["src/routes/[.]well-known/agent-configuration.ts", "Agent Auth's discovery document"],
  ["src/routes/settings/$tab.tsx", "settings, guarded on the server"],
  ["src/routes/api/auth/$.ts", "better-auth's endpoints"],
] as const;

function SessionPanel() {
  const session = useSession();
  const user = session.data?.user;
  if (session.isPending) return <div className="h-20 rounded-xl border bg-muted/40" />;
  if (!user) {
    return (
      <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
        <p className="flex-1 text-sm text-muted-foreground">
          You're signed out. Create an account to try everything below; nothing leaves this machine.
        </p>
        <Link className={cn(buttonVariants())} params={{ view: "sign-up" }} to="/auth/$view">
          Create an account
        </Link>
        <Link
          className={cn(buttonVariants({ variant: "outline" }))}
          params={{ view: "sign-in" }}
          to="/auth/$view"
        >
          Sign in
        </Link>
      </div>
    );
  }
  const twoFactor = "twoFactorEnabled" in user && user.twoFactorEnabled === true;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border p-4">
      <div className="grid flex-1 gap-1 text-sm">
        <span>
          {isGuest(user) ? (
            <>
              Signed in as a <span className="font-medium">guest</span>. Sign up from the menu to
              keep this account.
            </>
          ) : (
            <>
              Signed in as <span className="font-medium">{user.name}</span> ({user.email})
            </>
          )}
        </span>
        <span className="flex flex-wrap gap-1.5">
          <Badge variant={user.emailVerified ? "secondary" : "outline"}>
            {user.emailVerified ? "Email verified" : "Email not verified"}
          </Badge>
          <Badge variant={twoFactor ? "secondary" : "outline"}>
            {twoFactor ? "Two-factor on" : "Two-factor off"}
          </Badge>
        </span>
      </div>
      <Link
        className={cn(buttonVariants({ variant: "outline" }))}
        params={{ tab: "security" }}
        to="/settings/$tab"
      >
        Security settings
      </Link>
    </div>
  );
}

export function Overview() {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-10 px-4 py-10">
      <header className="max-w-3xl space-y-3">
        <p className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
          xmlking/ui · example app
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          The registry's suites, in a real TanStack Start app
        </h1>
        <p className="text-muted-foreground">
          The form suite and the auth suite, installed the way you would and wired to a real Better
          Auth server on SQLite, with magic link, email OTP, username, passkey, two-factor,
          organizations, API keys, admin, device sign in, AI agents and Turnstile. Emails go to the{" "}
          <Link className="underline underline-offset-4" to="/mail">
            Mailbox
          </Link>{" "}
          instead of being sent.
        </p>
      </header>

      <SessionPanel />

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">Try these</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tours.map((tour) => (
            <Link className="group rounded-xl" key={tour.title} {...tour.link}>
              <Card className="h-full transition-colors group-hover:bg-muted/50">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 [&_svg]:size-4 [&_svg]:text-muted-foreground">
                    {tour.icon}
                    {tour.title}
                  </CardTitle>
                  <CardDescription>{tour.description}</CardDescription>
                  <p className="pt-1 text-xs text-muted-foreground">{tour.hint}</p>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">How it's wired</h2>
        <ul className="divide-y rounded-xl border text-sm">
          {files.map(([file, what]) => (
            <li className="flex flex-wrap gap-x-3 gap-y-0.5 px-4 py-2.5" key={file}>
              <code className="font-mono text-xs leading-5">{file}</code>
              <span className="text-muted-foreground">{what}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
