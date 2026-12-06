import type * as React from "react";

import type { settingsTabs } from "@/registry/ui-sdk/lib/auth/paths";

export type SettingsTab = (typeof settingsTabs)[number];

/** What a plugin, like passkey or two-factor, adds to the auth views. */
export type AuthPlugin = {
  id: string;
  /** Rendered under the sign-in form, like "Sign in with a passkey". */
  signInMethods?: React.ComponentType[];
  /** Extra auth views by path segment, like `magic-link`, rendered by `<AuthView>`. */
  views?: Record<string, React.ComponentType<{ className?: string }>>;
  /**
   * Looks at what a password sign in answered and names the view to continue in, like
   * `two-factor`, instead of finishing. Return `undefined` to let the next plugin decide.
   */
  afterSignIn?: (data: unknown) => string | undefined;
  /**
   * Other ways to confirm it's the user before a sensitive change, like a passkey, shown
   * under the password. Call `onConfirmed` once the session is fresh again.
   */
  reauthenticateMethods?: React.ComponentType<{ onConfirmed: () => void }>[];
  /** Cards added to a settings tab, after the built-in ones. */
  settings?: { tab: SettingsTab; component: React.ComponentType }[];
};

export const defineAuthPlugin = <const T extends AuthPlugin>(plugin: T) => plugin;
