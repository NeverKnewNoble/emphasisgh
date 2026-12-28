"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { accountService, authService } from "@/services";
import { sessionKeys, sessionQueries } from "@/queries/auth";
import type { UseSessionResult } from "@/types/queries";
import type { ChangePasswordInput, DeleteAccountInput, ProfileInput } from "@/types/services";
import { clearPrivateQueries } from "@/utils/queryCache";

/* The signed-in person (customer or staff), from GET /api/auth/session.
   user is null when signed out; isPending is true until the first check has answered
   (always during the server render, which doesn't know the cookie). */
export function useSession(): UseSessionResult {
  const { data, isPending } = useQuery(sessionQueries.current());
  return { user: data ?? null, isPending };
}

/* Profile save: PATCH /api/account/profile returns the user, which is the session */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: ProfileInput) => accountService.updateProfile(input),
    onSuccess: (user) => queryClient.setQueryData(sessionKeys.current, user),
  });
}

/* Change password; other devices are signed out, this one stays signed in */
export function useChangePassword() {
  return useMutation({ mutationFn: (input: ChangePasswordInput) => authService.changePassword(input) });
}

/* Delete the account (password to confirm) → everything private is dropped → shop home page */
export function useDeleteAccount() {
  const queryClient = useQueryClient();
  const router = useRouter();
  return useMutation({
    mutationFn: (input: DeleteAccountInput) => accountService.deleteAccount(input),
    onSuccess: () => {
      clearPrivateQueries(queryClient);
      router.replace("/");
    },
  });
}
