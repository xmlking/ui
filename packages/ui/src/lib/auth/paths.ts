import { useNavigate, useRouterState } from "@tanstack/react-router";

import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";

/** The path segment of each built-in view, under `basePath`. */
export const authViewPaths = {
  signIn: "sign-in",
  signUp: "sign-up",
  forgotPassword: "forgot-password",
  resetPassword: "reset-password",
  verifyEmail: "verify-email",
  signOut: "sign-out",
  error: "error",
  callback: "callback",
  redirect: "redirect",
} as const;

/** The settings tabs, under `settingsPath`. */
export const settingsTabs = ["account", "security"] as const;

/**
 * `value` if it's a path on this site, else `fallback`. A `redirect` search param comes from
 * the URL, so anything that could leave the site, like `//evil.example`, is dropped.
 */
export function safeRedirect(value: string | null | undefined, fallback: string) {
  if (!value?.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}

/**
 * One search param of the current URL. It reads the raw search string, so it works whatever
 * search params the app's routes declare.
 */
export function useSearchParam(name: string) {
  return useRouterState({
    select: (state) => new URLSearchParams(state.location.searchStr).get(name),
  });
}

/**
 * Where to go after signing in: the URL's `redirect` param, else `redirectTo`. A redirect back
 * into the built-in auth views is ignored: signing in to land on sign in again goes nowhere.
 * The `redirect` view and plugins' views, like accepting an invitation, are followed: that's how
 * a signed-out visitor comes back to them.
 */
export function useRedirectTo() {
  const { basePath, redirectTo } = useAuth();
  const redirect = safeRedirect(useSearchParam("redirect"), redirectTo);
  if (redirect !== basePath && !redirect.startsWith(`${basePath}/`)) return redirect;
  const view = redirect.slice(basePath.length + 1).split(/[?#/]/)[0] ?? "";
  const builtIn = (Object.values(authViewPaths) as string[]).includes(view);
  return builtIn && view !== authViewPaths.redirect ? redirectTo : redirect;
}

/**
 * The auth views' paths. `link()` carries the current `redirect` param along, so a user sent
 * to sign in from a protected page can switch to sign up and still land back there.
 */
export function useAuthPaths() {
  const { basePath, settingsPath } = useAuth();
  const redirect = useSearchParam("redirect");
  const view = (segment: string) => `${basePath}/${segment}`;
  return {
    signIn: view(authViewPaths.signIn),
    signUp: view(authViewPaths.signUp),
    forgotPassword: view(authViewPaths.forgotPassword),
    resetPassword: view(authViewPaths.resetPassword),
    verifyEmail: view(authViewPaths.verifyEmail),
    signOut: view(authViewPaths.signOut),
    error: view(authViewPaths.error),
    callback: view(authViewPaths.callback),
    redirect: view(authViewPaths.redirect),
    settings: `${settingsPath}/${settingsTabs[0]}`,
    settingsTab: (tab: string) => `${settingsPath}/${tab}`,
    view,
    /** The callback view, continuing to `to`: a `callbackURL` for better-auth's emailed links. */
    callbackTo: (to: string) =>
      `${view(authViewPaths.callback)}?${new URLSearchParams({ redirect: to })}`,
    link: (path: string) =>
      redirect
        ? `${path}${path.includes("?") ? "&" : "?"}${new URLSearchParams({ redirect })}`
        : path,
  };
}

/**
 * Finishes a sign in: a plugin may continue it in another view, like two-factor, else it goes
 * to `redirect` or `redirectTo`.
 */
export function useFinishSignIn() {
  const { plugins } = useAuth();
  const paths = useAuthPaths();
  const redirectTo = useRedirectTo();
  const navigate = useNavigate();
  return async (data: unknown) => {
    const next = plugins.map((plugin) => plugin.afterSignIn?.(data)).find(Boolean);
    await navigate({ href: next ? paths.link(paths.view(next)) : redirectTo });
  };
}

/** An absolute URL on this site, for the links better-auth puts in emails and redirects. */
export function absoluteURL(path: string) {
  return new URL(path, window.location.origin).href;
}
