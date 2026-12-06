import type * as React from "react";

import type { settingsTabs } from "@/registry/ui-sdk/lib/auth/paths";

export type SettingsTab = (typeof settingsTabs)[number];

/** The built-in settings cards a plugin's card can take the place of. */
export type BuiltInSettingsCard =
  | "avatar"
  | "name"
  | "email"
  | "profile"
  | "appearance"
  | "password"
  | "sessions"
  | "accounts";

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
  /**
   * Cards added to a settings tab, after the built-in ones. With `replaces`, the card takes
   * that built-in card's place instead, like an email card that confirms with a code.
   */
  settings?: {
    tab: SettingsTab;
    component: React.ComponentType;
    replaces?: BuiltInSettingsCard;
  }[];
  /** Items for the UserButton menu, after Settings, like an account switcher. */
  userMenuItems?: React.ComponentType[];
  /**
   * The sign-in method used last on this device, like `"email"`, `"github"` or `"passkey"`, for
   * the "Last used" badge. Read in the browser only.
   */
  lastUsedMethod?: () => string | null | undefined;
};

export const defineAuthPlugin = <const T extends AuthPlugin>(plugin: T) => plugin;
