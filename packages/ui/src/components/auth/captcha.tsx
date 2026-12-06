import * as React from "react";

import type { AuthFetchOptions } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";

/**
 * The `<AuthProvider captcha>` widget for one form. `check()` is the form error while there's
 * no token; `fetchOptions()` sends the token; `reset()` shows a new widget after a submit,
 * since a token works once. Without a captcha it's all no-ops.
 *
 * A form error only clears when a field changes, and the widget isn't a field, so pass
 * `onToken` to clear it, like `() => form.setErrorMap({ onSubmit: undefined })`.
 */
export function useCaptcha(onToken?: () => void) {
  const { captcha } = useAuth();
  const { captcha: text } = useLocalization();
  const [token, setToken] = React.useState<string | null>(null);
  const [round, setRound] = React.useState(0);
  const Widget = captcha?.widget;
  return {
    widget: Widget && (
      <div className="flex justify-center">
        <Widget
          key={round}
          onToken={(value) => {
            setToken(value);
            if (value) onToken?.();
          }}
        />
      </div>
    ),
    check: () => (captcha && !token ? { form: text.required, fields: {} } : undefined),
    fetchOptions: (): AuthFetchOptions | undefined =>
      captcha && token
        ? { headers: { [captcha.header ?? "x-captcha-response"]: token } }
        : undefined,
    reset: () => {
      if (!captcha) return;
      setToken(null);
      setRound((count) => count + 1);
    },
  };
}
