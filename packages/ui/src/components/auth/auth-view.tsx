import { notFound } from "@tanstack/react-router";
import type * as React from "react";

import { RouterRedirect } from "@/registry/ui-sdk/components/auth/auth-card";
import { AuthRedirect } from "@/registry/ui-sdk/components/auth/auth-redirect";
import { AuthCallback, AuthError } from "@/registry/ui-sdk/components/auth/auth-result";
import { ForgotPassword } from "@/registry/ui-sdk/components/auth/forgot-password";
import { ResetPassword } from "@/registry/ui-sdk/components/auth/reset-password";
import { SignIn } from "@/registry/ui-sdk/components/auth/sign-in";
import { SignOut } from "@/registry/ui-sdk/components/auth/sign-out";
import { SignUp } from "@/registry/ui-sdk/components/auth/sign-up";
import { VerifyEmail } from "@/registry/ui-sdk/components/auth/verify-email";
import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { authViewPaths, useAuthPaths } from "@/registry/ui-sdk/lib/auth/paths";

const views: Record<string, React.ComponentType<{ className?: string }>> = {
  [authViewPaths.signIn]: SignIn,
  [authViewPaths.signUp]: SignUp,
  [authViewPaths.forgotPassword]: ForgotPassword,
  [authViewPaths.resetPassword]: ResetPassword,
  [authViewPaths.verifyEmail]: VerifyEmail,
  [authViewPaths.signOut]: SignOut,
  [authViewPaths.error]: AuthError,
  [authViewPaths.callback]: AuthCallback,
  [authViewPaths.redirect]: AuthRedirect,
};

const passwordViews = new Set<string>([
  authViewPaths.signUp,
  authViewPaths.forgotPassword,
  authViewPaths.resetPassword,
]);

/**
 * Renders the auth view for a path segment, like `sign-in`, so one route serves them all:
 * `createFileRoute("/auth/$view")` with `<AuthView view={params.view} />`. A plugin's view of
 * the same name replaces the built-in one. An unknown segment throws `notFound()`, which the
 * router shows with that route's `notFoundComponent`.
 */
export function AuthView({ view, className }: { view: string; className?: string }) {
  const { emailAndPassword, plugins } = useAuth();
  const paths = useAuthPaths();

  if (!emailAndPassword.enabled && passwordViews.has(view)) {
    return <RouterRedirect href={paths.link(paths.signIn)} />;
  }
  const View = plugins.find((plugin) => plugin.views?.[view])?.views?.[view] ?? views[view];
  if (!View) throw notFound();
  return <View className={className} />;
}
