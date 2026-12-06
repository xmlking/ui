import {
  AppWindowIcon,
  ArrowRightIcon,
  BlocksIcon,
  FingerprintIcon,
  KeyRoundIcon,
  SettingsIcon,
  TextCursorInputIcon,
} from "lucide-react";
import type * as React from "react";

// Custom pages render outside the docs' React providers: plain links, prefixed with the base.
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

const suites: {
  name: string;
  href?: string;
  icon: React.ReactNode;
  description: string;
  install?: string;
}[] = [
  {
    name: "Form",
    href: `${base}/docs/form`,
    icon: <TextCursorInputIcon />,
    description:
      "20 TanStack Form fields with one field API: text to date ranges, combobox to file upload.",
    install: "xmlking/ui/form-fields",
  },
  {
    name: "Sumo",
    href: `${base}/docs/sumo`,
    icon: <BlocksIcon />,
    description:
      "Primitives the ui-sdk styles don't ship: rating, segmented control, file upload, toaster.",
    install: "xmlking/ui/rating",
  },
  {
    name: "Auth",
    href: `${base}/docs/auth`,
    icon: <KeyRoundIcon />,
    description:
      "Better Auth views on TanStack Query and Router: sign in, sign up, password reset, email verification and the user menu.",
    install: "xmlking/ui/auth",
  },
  {
    name: "Auth Settings",
    href: `${base}/docs/auth/settings`,
    icon: <SettingsIcon />,
    description:
      "Account and security tabs: name, email, password, signed-in devices in a TanStack Table, connected accounts.",
    install: "xmlking/ui/auth-settings",
  },
  {
    name: "Auth Plugins",
    href: `${base}/docs/auth/magic-link`,
    icon: <FingerprintIcon />,
    description:
      "One item per Better Auth plugin: magic link, email OTP, username, passkey and two-factor with a QR code.",
    install: "xmlking/ui/auth-passkey",
  },
  {
    name: "Example app",
    href: "https://github.com/xmlking/ui/tree/main/apps/web",
    icon: <AppWindowIcon />,
    description:
      "A TanStack Start app with every form field and the auth suite on a real Better Auth server, on SQLite.",
    install: "vp run web#dev",
  },
];

export function Hero() {
  return (
    <section className="flex flex-col items-center gap-6 py-16 text-center">
      <p className="rounded-full border px-3 py-1 font-mono text-xs text-fd-muted-foreground">
        shadcn registry · Vercel UI SDK · TanStack
      </p>
      <h1 className="max-w-3xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl">
        Component suites for shadcn, built on UI SDK
      </h1>
      <p className="max-w-2xl text-lg text-pretty text-fd-muted-foreground">
        Form fields, primitives and a Better Auth UI. Installed into your project with{" "}
        <code>shadcn add</code>, styled by your <code>ui-sdk-*</code> style and theme, and yours to
        change.
      </p>
      <pre className="rounded-lg border bg-fd-card px-4 py-2.5 font-mono text-sm">
        <span className="text-fd-muted-foreground">$ </span>bunx shadcn@latest add
        xmlking/ui/form-fields
      </pre>
      <div className="flex flex-wrap justify-center gap-3">
        <a
          className="inline-flex items-center gap-2 rounded-lg bg-fd-primary px-4 py-2 text-sm font-medium text-fd-primary-foreground"
          href={`${base}/docs`}
        >
          Get started <ArrowRightIcon className="size-4" />
        </a>
        <a
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium"
          href="https://github.com/xmlking/ui"
        >
          GitHub
        </a>
      </div>
    </section>
  );
}

export function Suites() {
  return (
    <section className="grid gap-4 py-8 md:grid-cols-3">
      {suites.map((suite) => {
        const body = (
          <>
            <div className="flex items-center gap-2 font-semibold [&_svg]:size-5 [&_svg]:text-fd-muted-foreground">
              {suite.icon}
              {suite.name}
            </div>
            <p className="text-sm text-fd-muted-foreground">{suite.description}</p>
            {suite.install && (
              <code className="mt-auto truncate font-mono text-xs text-fd-muted-foreground">
                {suite.install}
              </code>
            )}
          </>
        );
        const card = "flex flex-col gap-3 rounded-xl border bg-fd-card p-5";
        return suite.href ? (
          <a
            className={`${card} transition-colors hover:bg-fd-accent`}
            href={suite.href}
            key={suite.name}
          >
            {body}
          </a>
        ) : (
          <div className={`${card} opacity-70`} key={suite.name}>
            {body}
          </div>
        );
      })}
    </section>
  );
}
