"use client";

import { useQuery } from "@tanstack/react-query";
import { useMemo, useSyncExternalStore } from "react";
import { useSession } from "@/hooks/useSession";
import { cartQueries } from "@/queries/cart";
import type { ApiError } from "@/services";
import type { CartDisplayLine, CartLine, UseCartResult } from "@/types/cart";
import { buyableSubtotal, getCartServerSnapshot, getCartSnapshot, getPromoServerSnapshot, getPromoSnapshot, subscribeCart, subscribePromo, toLineInputs, withQuote } from "@/utils/cart";

const useDeviceCart = () => useSyncExternalStore(subscribeCart, getCartSnapshot, getCartServerSnapshot);

/*
  Device lines (guest cart or buy-now) priced by POST /api/cart/quote: the server's prices,
  and a `problem` note on lines that can't be bought. Until the quote arrives the lines keep
  the prices saved with them. null stays null (not read yet).
*/
export function useQuotedLines(lines: CartLine[] | null, enabled = true) {
  const inputs = useMemo(() => (lines ? toLineInputs(lines) : []), [lines]);
  const quote = useQuery({ ...cartQueries.quote(inputs), enabled: enabled && inputs.length > 0 });
  const display = useMemo<CartDisplayLine[] | null>(
    () => (lines ? withQuote(lines, quote.data) : null),
    [lines, quote.data],
  );
  return { lines: display, error: quote.error };
}

/*
  The cart: the server cart when signed in, the device cart otherwise.
  null while it is still unknown (server render, session or cart loading).
*/
export function useCart(): UseCartResult | null {
  const { user, isPending } = useSession();
  const signedIn = !!user;
  const device = useDeviceCart();
  const server = useQuery(cartQueries.server(signedIn));
  const guest = useQuotedLines(device, !isPending && !signedIn);

  return useMemo(() => {
    if (isPending) return null;
    if (signedIn) {
      if (server.data) {
        const { lines, subtotal, dropped } = server.data;
        return { lines, subtotal, count: lines.length, signedIn, dropped, error: null };
      }
      if (server.error) return { lines: [], subtotal: 0, count: 0, signedIn, dropped: [], error: server.error as ApiError };
      return null;
    }
    if (!guest.lines) return null;
    return {
      lines: guest.lines,
      subtotal: buyableSubtotal(guest.lines),
      count: guest.lines.length,
      signedIn,
      dropped: [],
      error: guest.error as ApiError | null,
    };
  }, [isPending, signedIn, server.data, server.error, guest.lines, guest.error]);
}

/* The promo code applied on the cart page, until checkout uses it */
export function useSavedPromo() {
  return useSyncExternalStore(subscribePromo, getPromoSnapshot, getPromoServerSnapshot)?.promo ?? null;
}
