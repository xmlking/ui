import * as React from "react";

import { Toaster } from "@/registry/ui-sdk/components/sumo/toaster";
import type { AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";
import type { AuthField } from "@/registry/ui-sdk/lib/auth/fields";
import {
  type AuthLocalization,
  type LocalizationOverrides,
  mergeLocalization,
} from "@/registry/ui-sdk/lib/auth/localization";
import type { AuthPlugin } from "@/registry/ui-sdk/lib/auth/plugin";

export type EmailAndPasswordOptions = {
  enabled: boolean;
  rememberMe: boolean;
  forgotPassword: boolean;
  /** Match better-auth's `emailAndPassword.requireEmailVerification`. */
  requireEmailVerification: boolean;
  minPasswordLength: number;
  maxPasswordLength: number;
  /** A strength hint under new-password fields. It never blocks a submit. */
  strengthMeter: boolean;
};

export type AvatarOptions = {
  /**
   * Stores the cropped picture and resolves to its URL. Without it the picture is saved as a
   * data URL on the user, which suits small avatars only.
   */
  upload?: (file: File) => Promise<string>;
  /** Called with the old URL after a picture is replaced or removed, to clean up storage. */
  delete?: (url: string) => Promise<void>;
  /** Width and height of the saved picture, in pixels. Default 256. */
  size?: number;
};

/**
 * A captcha widget for better-auth's captcha plugin, like Cloudflare Turnstile, reCAPTCHA or
 * hCaptcha's React component. It shows on sign in, sign up and forgot password, and its token
 * goes with the request as the `header` better-auth reads.
 */
export type CaptchaOptions = {
  /** Renders the provider's widget and reports its token, or `null` once it expires. */
  widget: React.ComponentType<{ onToken: (token: string | null) => void }>;
  /** Default `x-captcha-response`. */
  header?: string;
};

/** The app's theme, from whatever provider it has, like next-themes' `useTheme()`. */
export type ThemeOptions = {
  /** The chosen theme, like `"system"`; `undefined` until the provider knows it. */
  theme: string | undefined;
  setTheme: (theme: string) => void;
  /** Default `["system", "light", "dark"]`. */
  themes?: string[];
};

export type AuthConfig = {
  /** `createAuthClient()` from better-auth/react, with the plugins' client plugins. */
  client: AuthClient;
  /** Where the auth views are routed: `${basePath}/sign-in`, `${basePath}/sign-up`, … */
  basePath?: string;
  settingsPath?: string;
  /** Where to go after signing in, unless the URL has a `redirect` search param. */
  redirectTo?: string;
  emailAndPassword?: Partial<EmailAndPasswordOptions>;
  /** Social providers configured on the server, like `["github", "google"]`. */
  socialProviders?: string[];
  plugins?: AuthPlugin[];
  /**
   * The server's `user.additionalFields` users fill in: at sign up, and on the settings'
   * Account tab.
   */
  additionalFields?: AuthField[];
  /** A delete-account card on the Account tab. Match better-auth's `user.deleteUser.enabled`. */
  deleteUser?: boolean;
  /** The avatar card on the Account tab; `false` hides it. */
  avatar?: AvatarOptions | false;
  /** An Appearance card and a theme menu in the UserButton. */
  theme?: ThemeOptions;
  captcha?: CaptchaOptions;
  localization?: LocalizationOverrides;
};

export type ResolvedAuthConfig = Required<
  Omit<AuthConfig, "emailAndPassword" | "localization" | "avatar" | "theme" | "captcha">
> & {
  captcha: CaptchaOptions | undefined;
  emailAndPassword: EmailAndPasswordOptions;
  avatar: (AvatarOptions & { size: number }) | false;
  theme: ThemeOptions | undefined;
  localization: AuthLocalization;
  overrides: LocalizationOverrides;
};

const AuthContext = React.createContext<ResolvedAuthConfig | null>(null);

/**
 * Configures the auth views. Render it inside your QueryClientProvider and router; it renders
 * a `<Toaster />` for auth notifications unless you pass `toaster={false}` and render your own.
 */
export function AuthProvider({
  children,
  toaster = true,
  client,
  basePath = "/auth",
  settingsPath = "/settings",
  redirectTo = "/",
  emailAndPassword,
  socialProviders = [],
  plugins = [],
  additionalFields = [],
  deleteUser = false,
  avatar = {},
  theme,
  captcha,
  localization,
}: AuthConfig & { children: React.ReactNode; toaster?: boolean }) {
  const value: ResolvedAuthConfig = {
    client,
    basePath,
    settingsPath,
    redirectTo,
    emailAndPassword: {
      enabled: true,
      rememberMe: false,
      forgotPassword: true,
      requireEmailVerification: false,
      minPasswordLength: 8,
      maxPasswordLength: 128,
      strengthMeter: false,
      ...emailAndPassword,
    },
    socialProviders,
    plugins,
    additionalFields,
    deleteUser,
    avatar: avatar && { size: 256, ...avatar },
    theme,
    captcha,
    localization: mergeLocalization(localization),
    overrides: localization ?? {},
  };
  return (
    <AuthContext value={value}>
      {children}
      {toaster && <Toaster />}
    </AuthContext>
  );
}

export function useAuth(): ResolvedAuthConfig {
  const config = React.use(AuthContext);
  if (!config) throw new Error("useAuth() needs an <AuthProvider> above it.");
  return config;
}

/** The suite's text, or with a namespace, a plugin's defaults merged with its overrides. */
export function useLocalization(): AuthLocalization;
export function useLocalization<T extends Record<string, string>>(
  namespace: string,
  defaults: T,
): T;
export function useLocalization(namespace?: string, defaults?: Record<string, string>) {
  const { localization, overrides } = useAuth();
  if (namespace === undefined) return localization;
  return { ...defaults, ...overrides[namespace] };
}
