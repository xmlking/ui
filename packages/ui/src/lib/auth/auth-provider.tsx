import * as React from "react";

import { Toaster } from "@/registry/ui-sdk/components/sumo/toaster";
import type { AuthClient } from "@/registry/ui-sdk/lib/auth/auth-client";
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
  localization?: LocalizationOverrides;
};

export type ResolvedAuthConfig = Required<Omit<AuthConfig, "emailAndPassword" | "localization">> & {
  emailAndPassword: EmailAndPasswordOptions;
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
      ...emailAndPassword,
    },
    socialProviders,
    plugins,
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
