import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { MailIcon } from "lucide-react";

import { getMail } from "#features/auth/auth.functions";

export const Route = createFileRoute("/mail")({
  component: Mailbox,
});

const time = new Intl.DateTimeFormat(undefined, { timeStyle: "medium" });

/** Development only: the emails better-auth would have sent. */
function Mailbox() {
  const mail = useQuery({ queryKey: ["mail"], queryFn: () => getMail(), refetchInterval: 2000 });
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-4 px-4 py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Mailbox</h1>
        <p className="text-sm text-muted-foreground">
          Sign-in links, codes and resets this server would have emailed. They're kept in memory
          until it restarts.
        </p>
      </header>
      {mail.data?.length === 0 && <p className="text-sm text-muted-foreground">No mail yet.</p>}
      <ul className="divide-y rounded-lg border">
        {mail.data?.map((message) => (
          <li className="flex items-start gap-3 p-3" key={message.id}>
            <MailIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="grid flex-1 gap-0.5 text-sm">
              <span className="font-medium">{message.subject}</span>
              <span className="text-muted-foreground">
                To {message.to} · {time.format(new Date(message.sentAt))}
              </span>
              {message.code && (
                <span className="font-mono text-lg tracking-widest">{message.code}</span>
              )}
              {message.url && (
                <a
                  className="break-all text-primary underline underline-offset-4"
                  href={message.url}
                >
                  Open link
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
