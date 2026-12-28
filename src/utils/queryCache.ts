import type { Query, QueryClient } from "@tanstack/react-query";
import { sessionKeys } from "@/queries/auth";
import { siteKeys } from "@/queries/site";

const isPrivate = (q: Query) => q.queryKey[0] !== siteKeys.content[0] && q.queryKey[0] !== sessionKeys.current[0];

/* After sign-out or account deletion: mark the person signed out (every useSession() re-renders
   and the cart and favourites hooks fall back to the device), then drop everything that belonged
   to them: cart, favourites, account, admin… The public site content stays, so the footer and
   home sections don't suspend and refetch. */
export function clearPrivateQueries(queryClient: QueryClient) {
  queryClient.setQueryData(sessionKeys.current, null);
  void queryClient.cancelQueries({ predicate: isPrivate });
  queryClient.removeQueries({ predicate: isPrivate });
}
