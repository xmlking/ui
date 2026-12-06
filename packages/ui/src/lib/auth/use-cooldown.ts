import * as React from "react";

/**
 * A countdown for resend buttons: `remaining` seconds until `start()` may be called again.
 * Pass `startNow` when the email was sent just before this view opened.
 */
export function useCooldown(seconds: number, startNow = false) {
  const [endsAt, setEndsAt] = React.useState(() => (startNow ? Date.now() + seconds * 1000 : 0));
  const [now, setNow] = React.useState(() => Date.now());

  React.useEffect(() => {
    if (endsAt <= Date.now()) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= endsAt) clearInterval(timer);
    }, 250);
    return () => clearInterval(timer);
  }, [endsAt]);

  return {
    remaining: Math.max(0, Math.ceil((endsAt - now) / 1000)),
    start: () => {
      const time = Date.now();
      setNow(time);
      setEndsAt(time + seconds * 1000);
    },
  };
}
