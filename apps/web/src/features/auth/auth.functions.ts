import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders } from "@tanstack/react-start/server";

import { auth, ensureDatabase, socialProviders } from "./auth.server";
import { listMail, mailTransport } from "./mailbox.server";

/** The signed-in session, read from the request's cookies, so it works during SSR too. */
export const getSession = createServerFn({ method: "GET" }).handler(async () => {
  await ensureDatabase();
  return auth.api.getSession({ headers: getRequestHeaders() });
});

/** What the server is configured with, for AuthProvider. */
export const getAuthConfig = createServerFn({ method: "GET" }).handler(() => ({ socialProviders }));

/** The development mailbox, newest first. */
export const getMail = createServerFn({ method: "GET" }).handler(() => ({
  transport: mailTransport,
  messages: listMail(),
}));
