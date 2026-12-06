import { cn } from "cn";
import * as React from "react";

import { Badge } from "@/registry/ui-sdk/components/ui/badge";

import { useAuth, useLocalization } from "@/registry/ui-sdk/lib/auth/auth-provider";

const subscribe = () => () => {};

/** The sign-in method used last on this device, from a plugin like `lastLoginMethodPlugin`. */
export function useLastUsedMethod() {
  const { plugins } = useAuth();
  const read = plugins.find((plugin) => plugin.lastUsedMethod)?.lastUsedMethod;
  // It's a cookie the browser reads; the server render has none, so hydration matches.
  return React.useSyncExternalStore(
    subscribe,
    () => read?.() ?? null,
    () => null,
  );
}

/**
 * "Last used", pinned to the top corner of the button of the sign-in method used last on this
 * device, so it marks the button without moving its label. The button needs `relative`.
 * `method` is better-auth's name for it, or several for a form that signs in more than one way.
 */
export function LastUsedBadge({
  method,
  className,
}: {
  method: string | readonly string[];
  className?: string;
}) {
  const { lastUsed: text } = useLocalization();
  const last = useLastUsedMethod();
  if (!last || !(typeof method === "string" ? [method] : method).includes(last)) return null;
  return (
    <Badge
      className={cn(
        "pointer-events-none absolute -top-2.5 end-2 border-border bg-background text-foreground shadow-xs",
        className,
      )}
      variant="outline"
    >
      {text.badge}
    </Badge>
  );
}
