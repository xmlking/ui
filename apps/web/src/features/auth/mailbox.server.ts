import { createEmailClient } from "@opencoredev/email-sdk";
import { resend } from "@opencoredev/email-sdk/resend";
import { smtp } from "@opencoredev/email-sdk/smtp";
import { memoryAdapter } from "@opencoredev/email-sdk/testing";

/**
 * Sends the auth emails through Email SDK: Resend with RESEND_API_KEY, any SMTP server (like a
 * local Mailpit) with SMTP_HOST, else a memory adapter the /mail page reads. Changing provider
 * changes the adapter here and nothing else; see .env.example.
 */

const from = process.env.EMAIL_FROM || "xmlking/ui <auth@example.com>";

// On globalThis so the dev server's module reloads keep the mailbox.
const store = globalThis as typeof globalThis & {
  __mailbox?: {
    memory: ReturnType<typeof memoryAdapter>;
    extras: Map<string, { url?: string; code?: string; sentAt: Date }>;
  };
};
const mailbox = (store.__mailbox ??= { memory: memoryAdapter(), extras: new Map() });

function adapter() {
  if (process.env.RESEND_API_KEY) return resend({ apiKey: process.env.RESEND_API_KEY });
  if (process.env.SMTP_HOST) {
    return smtp({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS ?? "" }
        : undefined,
    });
  }
  return mailbox.memory;
}

const transport = adapter();

const email = createEmailClient({
  adapters: [transport],
  // An example app shouldn't report usage; Email SDK's telemetry is on unless turned off.
  telemetry: false,
});

/** Where mail goes: `memory` means the /mail page, anything else a real provider. */
export const mailTransport: string = transport.name;

export async function sendEmail({
  to,
  subject,
  html,
  text,
  url,
  code,
}: {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** For the /mail page's quick link or code; never sent. */
  url?: string;
  code?: string;
}) {
  const result = await email.send({ from, to, subject, html, text });
  if (result.id) mailbox.extras.set(result.id, { url, code, sentAt: new Date() });
  // The subject and the provider's id only: never the body, which holds sign-in links and codes.
  console.info(
    `[mail] ${subject} → ${to} via ${result.adapter}${result.id ? ` (${result.id})` : ""}`,
  );
}

export type Mail = {
  id: string;
  to: string;
  subject: string;
  html?: string;
  url?: string;
  code?: string;
  sentAt: Date;
};

const address = (to: string | { email: string }) => (typeof to === "string" ? to : to.email);

/** The memory adapter's messages, newest first, for the /mail page. */
export function listMail(): Mail[] {
  return (mailbox.memory.raw?.sent ?? [])
    .map(({ message, response }) => {
      const id = response.id ?? "";
      const extra = mailbox.extras.get(id);
      return {
        id,
        to: [message.to].flat().map(address).join(", "),
        subject: message.subject,
        html: message.html,
        url: extra?.url,
        code: extra?.code,
        sentAt: extra?.sentAt ?? new Date(0),
      };
    })
    .reverse()
    .slice(0, 50);
}
