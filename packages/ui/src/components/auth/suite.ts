import { defineSuite } from "../../../scripts/suite";

/** The auth suite: Better Auth views on TanStack Query, Form and Router. Read by scripts/build-registry.ts. */
export default defineSuite({
  core: {
    name: "auth",
    title: "Auth",
    description:
      "Better Auth views on TanStack Query, Form and Router: sign in, sign up, forgot and reset password, verify email, sign out, social buttons and the user menu, with AuthProvider, session and mutation hooks, error messages for better-auth's codes, overridable text and the plugin type.",
    files: [
      "auth-card.tsx",
      "auth-form.tsx",
      "auth-view.tsx",
      "forgot-password.tsx",
      "provider-buttons.tsx",
      "provider-icons.tsx",
      "reset-password.tsx",
      "sign-in.tsx",
      "sign-out.tsx",
      "sign-up.tsx",
      "user-avatar.tsx",
      "user-button.tsx",
      "verify-email.tsx",
    ],
    lib: [
      "auth-client.ts",
      "auth-provider.tsx",
      "errors.ts",
      "localization.ts",
      "paths.ts",
      "plugin.ts",
      "queries.ts",
      "use-cooldown.ts",
    ],
    docs: "Wrap your app in <AuthProvider client={authClient}>, inside its QueryClientProvider and TanStack Router, then render <AuthView view={params.view} /> from an /auth/$view route.",
  },
  items: {},
});
