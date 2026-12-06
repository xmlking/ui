import { createFileRoute, Link } from "@tanstack/react-router";
import { AuthView } from "@xmlking/ui/components/auth/auth-view";
import { z } from "zod";

export const Route = createFileRoute("/auth/$view")({
  // Declares `redirect` so guards can send users here with it, typed; the views read the rest,
  // like `token`, themselves.
  validateSearch: z.looseObject({ redirect: z.string().optional() }),
  component: AuthPage,
  notFoundComponent: NotFound,
});

function AuthPage() {
  const { view } = Route.useParams();
  return (
    <main className="flex min-h-[calc(100svh-3rem)] items-center justify-center p-4">
      <AuthView view={view} />
    </main>
  );
}

function NotFound() {
  return (
    <main className="flex flex-col items-center gap-2 p-10 text-center">
      <h1 className="text-xl font-semibold">Page not found</h1>
      <Link
        className="text-sm underline underline-offset-4"
        params={{ view: "sign-in" }}
        to="/auth/$view"
      >
        Go to sign in
      </Link>
    </main>
  );
}
