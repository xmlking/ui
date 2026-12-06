/**
 * A development mailbox: better-auth's emails land here, and on the console, instead of being
 * sent. The /mail page lists them. Swap `deliver` for your email provider in production.
 */
export type Mail = {
  id: string;
  to: string;
  subject: string;
  /** A link to open, like a magic link or a password reset. */
  url?: string;
  /** A code to type, like an email OTP. */
  code?: string;
  sentAt: Date;
};

// On globalThis so the dev server's module reloads keep the mailbox.
const store = globalThis as typeof globalThis & { __mailbox?: Mail[] };
const mailbox = (store.__mailbox ??= []);

export function deliver(mail: Omit<Mail, "id" | "sentAt">) {
  mailbox.unshift({ ...mail, id: crypto.randomUUID(), sentAt: new Date() });
  console.info(`[mail] ${mail.subject} → ${mail.to}: ${mail.url ?? mail.code ?? ""}`);
}

export function listMail() {
  return mailbox.slice(0, 50);
}
