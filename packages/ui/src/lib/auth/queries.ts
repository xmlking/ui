import {
  type QueryKey,
  queryOptions,
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "@ui-sdk/react/toast";

import type { AuthClient, AuthResult } from "@/registry/ui-sdk/lib/auth/auth-client";
import { useAuth } from "@/registry/ui-sdk/lib/auth/auth-provider";
import { errorMessage, unwrap } from "@/registry/ui-sdk/lib/auth/errors";

export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
  sessions: () => [...authKeys.all, "sessions"] as const,
  accounts: () => [...authKeys.all, "accounts"] as const,
};

export const sessionQueryOptions = (client: AuthClient) =>
  queryOptions({
    queryKey: authKeys.session(),
    queryFn: () => unwrap(client.getSession()),
    staleTime: 60_000,
  });

/** The user's sessions, most recently active first. */
export const sessionsQueryOptions = (client: AuthClient) =>
  queryOptions({
    queryKey: authKeys.sessions(),
    queryFn: async () =>
      (await unwrap(client.listSessions())).toSorted(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
  });

export const accountsQueryOptions = (client: AuthClient) =>
  queryOptions({ queryKey: authKeys.accounts(), queryFn: () => unwrap(client.listAccounts()) });

/** The signed-in user and session, or `null` when signed out. */
export function useSession() {
  const { client } = useAuth();
  return useQuery(sessionQueryOptions(client));
}

export function useSessions() {
  const { client } = useAuth();
  return useQuery(sessionsQueryOptions(client));
}

export function useAccounts() {
  const { client } = useAuth();
  return useQuery(accountsQueryOptions(client));
}

type AuthMutationOptions<TData, TVariables> = Omit<
  UseMutationOptions<TData, Error, TVariables>,
  "mutationFn"
> & {
  /** Queries to refetch after it succeeds. By default every auth query. */
  invalidates?: QueryKey[];
  /** A success toast. */
  successMessage?: string;
  /** Show failures as an error toast. Turn it off where a form shows them inline. */
  toastErrors?: boolean;
};

/**
 * A better-auth call as a TanStack mutation: it throws the call's error, refetches the auth
 * queries it affects, and toasts the outcome.
 */
export function useAuthMutation<TVariables = void, TData = unknown>(
  call: (client: AuthClient, variables: TVariables) => Promise<AuthResult<TData>>,
  {
    invalidates = [authKeys.all],
    successMessage,
    toastErrors = true,
    onSuccess,
    onError,
    ...options
  }: AuthMutationOptions<TData, TVariables> = {},
) {
  const { client, localization } = useAuth();
  const queryClient = useQueryClient();
  return useMutation<TData, Error, TVariables>({
    mutationKey: authKeys.all,
    mutationFn: (variables) => unwrap(call(client, variables)),
    ...options,
    onSuccess: async (...args) => {
      await Promise.all(invalidates.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      // Invalidating only refetches queries in use. The session must be current even unused:
      // a sign in navigates next, and the page it lands on reads the session from the cache.
      const session = authKeys.session();
      if (invalidates.some((key) => session.join().startsWith(key.join()))) {
        await queryClient.refetchQueries({ queryKey: session, type: "all" });
      }
      if (successMessage) toast.success(successMessage);
      await onSuccess?.(...args);
    },
    onError: (...args) => {
      if (toastErrors) toast.error(errorMessage(args[0], localization));
      return onError?.(...args);
    },
  });
}
