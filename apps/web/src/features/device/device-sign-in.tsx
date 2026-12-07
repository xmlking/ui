import { QRCode } from "@xmlking/ui/components/auth/two-factor/qr-code";
import { Button, buttonVariants } from "@xmlking/ui/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@xmlking/ui/components/ui/card";
import { Spinner } from "@xmlking/ui/components/ui/spinner";
import { CircleCheckIcon, CircleXIcon, ExternalLinkIcon, TvIcon } from "lucide-react";
import * as React from "react";

import { authClient } from "#lib/auth-client";

// What a TV or CLI would call itself, in better-auth's device_code table.
const CLIENT_ID = "example-tv";
const GRANT_TYPE = "urn:ietf:params:oauth:grant-type:device_code";

type Code = {
  deviceCode: string;
  userCode: string;
  link: string;
  linkWithCode: string;
  interval: number;
  expiresAt: number;
};

type DeviceCode = {
  device_code: string;
  user_code: string;
  verification_uri: string;
  verification_uri_complete: string;
  interval: number;
  expires_in: number;
};

type State =
  | { step: "idle" }
  | { step: "requesting" }
  | { step: "waiting"; code: Code }
  | { step: "signed-in"; name: string; email: string }
  | { step: "denied" }
  | { step: "expired" }
  | { step: "failed"; message: string };

const display = (code: string) =>
  code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;

/** The device's new session, read with its token like a device would, not the browser's cookie. */
async function whoAmI(token: string) {
  const response = await fetch("/api/auth/get-session", {
    credentials: "omit",
    headers: { authorization: `Bearer ${token}` },
  });
  const session = (await response.json()) as { user?: { name: string; email: string } } | null;
  return session?.user;
}

/**
 * Plays the device in better-auth's device authorization: asks for a code, shows it with the
 * link to enter it, and polls until someone approves or denies it there.
 */
export function DeviceSignIn() {
  const [state, setState] = React.useState<State>({ step: "idle" });

  const start = async () => {
    setState({ step: "requesting" });
    // agent-auth also names an endpoint `deviceCode`, which hides `authClient.device.code`
    // from the client's types; the request is the same.
    const { data, error } = await authClient.$fetch<DeviceCode>("/device/code", {
      method: "POST",
      body: { client_id: CLIENT_ID, scope: "openid profile" },
    });
    if (error || !data) {
      const description = (error as { error_description?: string } | null)?.error_description;
      setState({ step: "failed", message: description || "No code." });
      return;
    }
    setState({
      step: "waiting",
      code: {
        deviceCode: data.device_code,
        userCode: data.user_code,
        link: data.verification_uri,
        linkWithCode: data.verification_uri_complete,
        interval: data.interval,
        expiresAt: Date.now() + data.expires_in * 1000,
      },
    });
  };

  const code = state.step === "waiting" ? state.code : undefined;
  React.useEffect(() => {
    if (!code) return;
    let interval = code.interval;
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      const { data, error } = await authClient.device.token({
        grant_type: GRANT_TYPE,
        device_code: code.deviceCode,
        client_id: CLIENT_ID,
      });
      if (stopped) return;
      if (data) {
        const user = await whoAmI(data.access_token);
        setState(
          user
            ? { step: "signed-in", name: user.name, email: user.email }
            : { step: "failed", message: "Signed in, but the session couldn't be read." },
        );
        return;
      }
      const reason = error?.error;
      if (reason === "access_denied") return setState({ step: "denied" });
      if (reason === "expired_token") return setState({ step: "expired" });
      // The server asks to poll less often; RFC 8628 says by 5 seconds more.
      if (reason === "slow_down") interval += 5;
      else if (reason !== "authorization_pending") {
        return setState({ step: "failed", message: error?.error_description || "Failed." });
      }
      timer = setTimeout(poll, interval * 1000);
    };
    timer = setTimeout(poll, interval * 1000);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [code]);

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TvIcon aria-hidden="true" className="size-5 text-muted-foreground" />
          Living room TV
        </CardTitle>
        <CardDescription>
          A pretend TV, signing in with a code instead of a keyboard. Enter its code in another tab,
          or on your phone.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4 text-center">
        {state.step === "idle" && <Button onClick={start}>Sign in on this TV</Button>}
        {state.step === "requesting" && <Spinner className="size-6" />}
        {state.step === "waiting" && (
          <>
            <p className="text-sm text-muted-foreground">
              Go to <span className="font-medium text-foreground">{state.code.link}</span> and enter
            </p>
            <code className="font-mono text-3xl font-semibold tracking-widest">
              {display(state.code.userCode)}
            </code>
            <QRCode
              className="size-40"
              label="Scan to open the link with the code"
              value={state.code.linkWithCode}
            />
            <a
              className={buttonVariants({ variant: "outline" })}
              href={state.code.linkWithCode}
              rel="noreferrer"
              target="_blank"
            >
              <ExternalLinkIcon aria-hidden="true" data-icon="inline-start" />
              Open the link in a new tab
            </a>
            <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
              <Spinner />
              Waiting for approval…
            </p>
          </>
        )}
        {state.step === "signed-in" && (
          <>
            <CircleCheckIcon aria-hidden="true" className="size-10 text-primary" />
            <p role="status">
              Signed in as <span className="font-medium">{state.name}</span> ({state.email}).
            </p>
            <p className="text-sm text-muted-foreground">
              The TV has its own session: it shows in Settings, Security, where you can sign it out.
            </p>
            <Button onClick={() => setState({ step: "idle" })} variant="outline">
              Start over
            </Button>
          </>
        )}
        {(state.step === "denied" || state.step === "expired" || state.step === "failed") && (
          <>
            <CircleXIcon aria-hidden="true" className="size-10 text-destructive" />
            <p role="status">
              {state.step === "denied"
                ? "The request was denied."
                : state.step === "expired"
                  ? "The code expired before anyone entered it."
                  : state.message}
            </p>
            <Button onClick={start} variant="outline">
              Get a new code
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}
