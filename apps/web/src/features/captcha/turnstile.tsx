import type { CaptchaOptions } from "@xmlking/ui/lib/auth/auth-provider";
import * as React from "react";

// Cloudflare's testing site key: always passes, on any hostname. Pair it with the testing
// secret on the server (see auth.server.ts), or set both in .env.
const TESTING_SITE_KEY = "1x00000000000000000000AA";
const siteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || TESTING_SITE_KEY;

type Turnstile = {
  render(
    element: HTMLElement,
    options: {
      sitekey: string;
      theme?: "auto" | "light" | "dark";
      callback: (token: string) => void;
      "expired-callback": () => void;
      "error-callback": () => void;
    },
  ): string;
  remove(id: string): void;
};

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let script: Promise<Turnstile> | undefined;

/** Cloudflare's script, loaded once, the first time a form shows the widget. */
function loadTurnstile() {
  script ??= new Promise<Turnstile>((resolve, reject) => {
    const tag = document.createElement("script");
    tag.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    tag.async = true;
    tag.onload = () =>
      window.turnstile ? resolve(window.turnstile) : reject(new Error("No Turnstile"));
    tag.onerror = () => {
      script = undefined;
      reject(new Error("Couldn't load Turnstile"));
    };
    document.head.append(tag);
  });
  return script;
}

/** Cloudflare Turnstile, for `<AuthProvider captcha={{ widget }}>`. */
export const TurnstileWidget: CaptchaOptions["widget"] = ({ onToken }) => {
  const container = React.useRef<HTMLDivElement>(null);
  const [failed, setFailed] = React.useState(false);
  // The widget lives outside React; it calls the latest onToken, not the first one.
  const latest = React.useRef(onToken);
  React.useEffect(() => {
    latest.current = onToken;
  });
  React.useEffect(() => {
    let id: string | undefined;
    let turnstile: Turnstile | undefined;
    let cancelled = false;
    loadTurnstile().then(
      (loaded) => {
        if (cancelled || !container.current) return;
        turnstile = loaded;
        id = loaded.render(container.current, {
          sitekey: siteKey,
          theme: "auto",
          callback: (token) => latest.current(token),
          "expired-callback": () => latest.current(null),
          "error-callback": () => latest.current(null),
        });
      },
      () => setFailed(true),
    );
    return () => {
      cancelled = true;
      if (id !== undefined) turnstile?.remove(id);
    };
  }, []);
  return (
    <div className="flex min-h-[65px] flex-col items-center justify-center">
      <div ref={container} />
      {failed && (
        <p className="text-sm text-destructive" role="alert">
          The security check couldn't load. Check your connection and reload.
        </p>
      )}
    </div>
  );
};
