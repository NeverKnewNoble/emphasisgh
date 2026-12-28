import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { isApiError } from "@/services";
import { sessionKeys } from "./auth";

/*
  Shared defaults for every query and mutation.
  Services already log errors through errorManager, so nothing is logged here.
  A 401 anywhere means the session is gone: mark the viewer signed out.
*/
export function makeQueryClient() {
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError: (err) => signedOutOn(err) }),
    mutationCache: new MutationCache({ onError: (err) => signedOutOn(err) }),
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false, // admin lists that should refresh on focus turn it back on
        retry: (count, err) => isApiError(err) && err.retryable && count < 2,
      },
      mutations: { retry: false },
    },
  });

  function signedOutOn(err: unknown) {
    if (isApiError(err) && err.needsSignIn) client.setQueryData(sessionKeys.current, null);
  }

  return client;
}

let browserClient: QueryClient | undefined;

/* A fresh client for each server render; one shared client in the browser */
export function getQueryClient() {
  if (typeof window === "undefined") return makeQueryClient();
  return (browserClient ??= makeQueryClient());
}
