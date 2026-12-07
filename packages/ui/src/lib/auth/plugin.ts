import type * as React from "react";

import type { User } from "@/registry/ui-sdk/lib/auth/auth-client";
import type { settingsTabs } from "@/registry/ui-sdk/lib/auth/paths";

/** The built-in settings tabs. */
export type BuiltInSettingsTab = (typeof settingsTabs)[number];

/** A settings tab: a built-in one, or one a plugin adds with `settingsTabs`. */
export type SettingsTab = BuiltInSettingsTab | (string & {});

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
  /**
   * Tabs added to the settings, after Account and Security, like `organization`. `label` can be
   * an element that reads the plugin's text, so it follows `localization`.
   */
  settingsTabs?: {
    id: string;
    label: React.ReactNode;
    /** Shows the tab only to some users, like admins; the rest get "not found" there. */
    when?: (user: User) => boolean;
  }[];
  /**
   * Cards on the organization plugin's Organization tab, for the active organization, after its
   * own cards and before leaving or deleting it, like the organization's API keys.
   */
  organizationCards?: React.ComponentType<{ organizationId: string }>[];
  /**
   * Pages of the admin plugin's Admin tab, after Users, like every organization. The tab shows
   * them as sub-tabs, each at `?section=<id>`.
   */
  adminSections?: { id: string; label: React.ReactNode; component: React.ComponentType }[];
  /**
   * Counts on the UserButton's avatar, like pending invitations, each a component that renders
   * an `<AvatarCount>` or nothing. They're part of the button's name for screen readers.
   */
  userButtonBadges?: React.ComponentType[];
  /**
   * Menu items that need the user's attention, like pending invitations: right after Settings,
   * before every plugin's `userMenuItems`, whatever order the plugins are in.
   */
  userMenuNotices?: React.ComponentType[];
  /** Items for the UserButton menu, after Settings, like an account switcher. */
  userMenuItems?: React.ComponentType[];
  /**
   * The sign-in method used last on this device, like `"email"`, `"github"` or `"passkey"`, for
   * the "Last used" badge. Read in the browser only.
   */
  lastUsedMethod?: () => string | null | undefined;
};

export const defineAuthPlugin = <const T extends AuthPlugin>(plugin: T) => plugin;
