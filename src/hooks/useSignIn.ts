"use client";

import { useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { authService, cartService, favouritesService } from "@/services";
import { sessionKeys } from "@/queries/auth";
import { cartKeys } from "@/queries/cart";
import { favouritesKeys } from "@/queries/favourites";
import type { CartView, ForgotPasswordInput, GoogleSignInInput, PublicUser, ResetPasswordInput, StaffSignInInput } from "@/types/services";
import type { SignInRequest } from "@/types/queries";
import { clearCart, getCartSnapshot } from "@/utils/cart";
import { deviceCartInputs, deviceFavouriteIds } from "@/utils/deviceMerge";
import { getFavouritesSnapshot, removeFavourite } from "@/utils/favourites";

/*
  Customer sign-in and sign-up (docs/04 §5.6), shared by AuthForm and checkout:
  1. login / signUp → the user goes into ["auth","session"]
  2. the device cart is merged into the account cart → ["cart"], then cleared on the device
  3. device favourites are merged → ["favourites"], then cleared on the device
  A failed merge never fails the sign-in: the device copy is kept and can be merged next time.
  In a submit handler: try { await signIn.mutateAsync(req) } catch (err) { errorManager.message(err), err.fields }
*/
export function useSignIn() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (req: SignInRequest) => {
      const user = req.mode === "login" ? await authService.login(req.input) : await authService.signUp(req.input);
      queryClient.setQueryData(sessionKeys.current, user);
      await mergeDevice(queryClient);
      return user;
    },
  });
}

/* Steps 2 and 3 above. A failed merge keeps the device copy so it can be merged next time. */
async function mergeDevice(queryClient: QueryClient) {
  const lines = deviceCartInputs(getCartSnapshot());
  const favourites = deviceFavouriteIds(getFavouritesSnapshot());

  await Promise.all([
    lines.length > 0 &&
      cartService
        .mergeFromDevice(lines)
        .then(({ lines: merged, subtotal, dropped }) => {
          queryClient.setQueryData<CartView>(cartKeys.all, { lines: merged, subtotal, dropped });
          clearCart();
        })
        .catch(() => undefined),
    favourites.length > 0 &&
      favouritesService
        .mergeFromDevice(favourites)
        .then((items) => {
          queryClient.setQueryData(favouritesKeys.all, items);
          favourites.forEach(removeFavourite);
        })
        .catch(() => undefined),
  ]);
}

/* Set before leaving for Google, cleared once the device cart has been merged */
const MERGE_AFTER_GOOGLE = "emf:merge-after-google";

/*
  "Continue with Google": asks the server for Google's page and goes there. Google sends the
  browser back signed in; useMergeAfterGoogle then merges the device cart and favourites.
*/
export function useGoogleSignIn() {
  return useMutation({
    mutationFn: async (input: GoogleSignInInput) => {
      const url = await authService.googleSignIn(input);
      window.sessionStorage.setItem(MERGE_AFTER_GOOGLE, "1");
      window.location.assign(url);
    },
  });
}

/* Runs in the navbar: once the user is back from Google and signed in, merge the device copies */
export function useMergeAfterGoogle(user: PublicUser | null) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!user || window.sessionStorage.getItem(MERGE_AFTER_GOOGLE) !== "1") return;
    window.sessionStorage.removeItem(MERGE_AFTER_GOOGLE);
    void mergeDevice(queryClient);
  }, [user, queryClient]);
}

/* Staff sign-in: POST /api/admin/auth/login, then the session is read again (it carries the role) */
export function useStaffSignIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StaffSignInInput) => authService.staffLogin(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sessionKeys.current }),
  });
}

/* "Forgot password": always answers the same, whether or not the account exists */
export function useForgotPassword() {
  return useMutation({ mutationFn: (input: ForgotPasswordInput) => authService.forgotPassword(input) });
}

/* New password from the emailed link; 422 fields.token when the link has expired */
export function useResetPassword() {
  return useMutation({ mutationFn: (input: ResetPasswordInput) => authService.resetPassword(input) });
}
