import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronDownIcon, MailIcon } from "lucide-react";
import * as React from "react";

import { getMail } from "#features/auth/auth.functions";

export const Route = createFileRoute("/mail")({
  component: Mailbox,
});

const time = new Intl.DateTimeFormat(undefined, { timeStyle: "medium" });

/**
 * The email as sent. Scripts stay off; `allow-same-origin` only lets the frame be measured, and
 * links open in a new tab, as they would from a mail app.
 */
function EmailFrame({ html, title }: { html: string; title: string }) {
  const [height, setHeight] = React.useState(640);
  return (
    <iframe
      className="mt-2 w-full rounded-md border bg-[#f4f4f5]"
      onLoad={(event) => {
        const page = event.currentTarget.contentDocument;
        if (page) setHeight(page.documentElement.scrollHeight);
      }}
      sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"
      srcDoc={html.replace("<head>", '<head><base target="_blank">')}
      style={{ height }}
      title={title}
    />
  );
}

/** Development only: the emails better-auth would have sent. */
function Mailbox() {
  const mail = useQuery({ queryKey: ["mail"], queryFn: () => getMail(), refetchInterval: 2000 });
  const [open, setOpen] = React.useState<string>();
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Mailbox</h1>
        <p className="text-sm text-muted-foreground">
          The emails this server sent, rendered from the registry's react-email templates and sent
          with{" "}
          <a className="underline underline-offset-4" href="https://email-sdk.dev">
            Email SDK
          </a>
          . Without a provider in .env, its memory adapter keeps them here until the server
          restarts.
        </p>
      </header>
      {mail.data && mail.data.transport !== "memory" && (
        <p className="rounded-lg border p-3 text-sm">
          Mail goes out through <strong>{mail.data.transport}</strong>, so it's in the recipients'
          inboxes, not here.
        </p>
      )}
      {mail.data?.transport === "memory" && mail.data.messages.length === 0 && (
        <p className="text-sm text-muted-foreground">No mail yet.</p>
      )}
      <ul className="divide-y rounded-lg border empty:hidden">
        {mail.data?.messages.map((message) => (
          <li className="flex items-start gap-3 p-3" key={message.id}>
            <MailIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="grid min-w-0 flex-1 gap-0.5 text-sm">
              <span className="font-medium">{message.subject}</span>
              <span className="text-muted-foreground">
                To {message.to} · {time.format(new Date(message.sentAt))}
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
                {message.code && (
                  <span className="font-mono text-lg tracking-widest">{message.code}</span>
                )}
                {message.url && (
                  <a className="text-primary underline underline-offset-4" href={message.url}>
                    Open link
                  </a>
                )}
                {message.html && (
                  <button
                    aria-expanded={open === message.id}
                    className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
                    onClick={() => setOpen(open === message.id ? undefined : message.id)}
                    type="button"
                  >
                    {open === message.id ? "Hide email" : "View email"}
                    <ChevronDownIcon
                      aria-hidden="true"
                      className={`size-4 transition-transform ${open === message.id ? "rotate-180" : ""}`}
                    />
                  </button>
                )}
              </span>
              {message.html && open === message.id && (
                <EmailFrame html={message.html} title={message.subject} />
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
