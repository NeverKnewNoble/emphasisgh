"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authService } from "@/services";
import type { SignOutArea } from "@/types/queries";
import { clearPrivateQueries } from "@/utils/queryCache";
import { notify } from "@/utils/toast";

/*
  Sign out (docs/04 §5.6): POST /api/auth/logout → drop every cached query → back to the shop
  home page, or to staff sign-in from the admin. If the request fails the person is still
  treated as signed out on this device.
  The toast lives here (not in AccountMenu, AccountNav, AdminShell or ProfileView) so every
  "Sign out" button says the same thing; it shows before the page changes and stays up after.
*/
export function useSignOut(area: SignOutArea = "shop") {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    // true when the server ended the session too, false when only this device was signed out
    mutationFn: () =>
      authService
        .logout()
        .then(() => true)
        .catch(() => false),
    onSettled: (ended) => {
      clearPrivateQueries(queryClient);
      if (ended === false)
        notify.warning("Signed out on this device", { id: "sign-out", description: "We couldn’t reach the server, so sign out on your other devices too if you share them." });
      else if (area === "admin") notify.success("Signed out", { id: "sign-out", description: "You’ve left the shop admin." });
      else
        notify.success("Signed out", {
          id: "sign-out",
          description: "Thanks for printing with EMFARSIS.",
          action: { label: "Sign in again", onClick: () => router.push("/auth/login") },
        });
      router.replace(area === "admin" ? "/admin/login" : "/");
    },
  });
}
