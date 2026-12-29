"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/hooks/useSession";
import { cartKeys } from "@/queries/cart";
import { cartService, type ApiError, type CartView } from "@/services";
import type { CartLine, UseCartActionsResult } from "@/types/cart";
import { addToCart, clearCart, EMPTY_CART_VIEW, isSizeMixLine, removeFromCart, setLineQuantity, toLineInput, withQuantity } from "@/utils/cart";
import { notify } from "@/utils/toast";

/* every server-cart write shares this key, so a reply is only written to the cache when it is the last one in flight */
const CART_WRITE = ["cart", "write"] as const;

/*
  Cart writes. Signed in: cartService → the returned cart goes straight into ["cart"]
  (the quantity stepper is optimistic and rolls back on error). Guest: the device store,
  whose quote key changes with the lines, so prices refresh by themselves.
*/
export function useCartActions(): UseCartActionsResult {
  const signedIn = !!useSession().user;
  const qc = useQueryClient();

  /* write a reply unless a newer write is still on its way (it will bring a fresher cart) */
  const settle = (view: CartView) => {
    if (qc.isMutating({ mutationKey: CART_WRITE }) <= 1) qc.setQueryData(cartKeys.all, view);
  };

  const add = useMutation<CartView, ApiError, CartLine>({
    mutationKey: CART_WRITE,
    mutationFn: (line) => cartService.addLine(toLineInput(line)),
    onSuccess: settle,
  });

  const setQuantity = useMutation<CartView, ApiError, { id: string; quantity: number }, { previous?: CartView }>({
    mutationKey: CART_WRITE,
    mutationFn: ({ id, quantity }) => cartService.setQuantity(id, quantity),
    onMutate: async ({ id, quantity }) => {
      await qc.cancelQueries({ queryKey: cartKeys.all, exact: true });
      const previous = qc.getQueryData<CartView>(cartKeys.all);
      if (previous) qc.setQueryData(cartKeys.all, withQuantity(previous, id, quantity));
      return { previous };
    },
    /* the stepper fires on every click, so only a failure is toasted (here, as no caller awaits it) */
    onError: (err, _vars, ctx) => {
      if (ctx?.previous) qc.setQueryData(cartKeys.all, ctx.previous);
      void qc.invalidateQueries({ queryKey: cartKeys.all, exact: true });
      notify.error(err, { id: "cart-quantity", title: "Couldn’t change the quantity" });
    },
    onSuccess: settle,
  });

  const remove = useMutation<CartView, ApiError, string>({
    mutationKey: CART_WRITE,
    mutationFn: (id) => cartService.removeLine(id),
    onSuccess: settle,
  });

  const clear = useMutation<void, ApiError, void>({
    mutationKey: CART_WRITE,
    mutationFn: () => cartService.clear(),
    onSuccess: () => qc.setQueryData(cartKeys.all, EMPTY_CART_VIEW),
  });

  return {
    add: async (line) => {
      if (!signedIn) return addToCart(line);
      await add.mutateAsync(line);
    },
    setQuantity: (id, quantity) => {
      if (!signedIn) return setLineQuantity(id, quantity);
      const line = qc.getQueryData<CartView>(cartKeys.all)?.lines.find((l) => l.id === id);
      const next = Math.max(line?.minQuantity ?? 1, quantity);
      /* a split of sizes is changed on the product page, never here */
      if (line && (line.quantity === next || isSizeMixLine(line))) return;
      setQuantity.mutate({ id, quantity: next });
    },
    remove: async (id) => {
      if (!signedIn) return removeFromCart(id);
      await remove.mutateAsync(id);
    },
    clear: async () => {
      if (!signedIn) return clearCart();
      await clear.mutateAsync();
    },
    error: setQuantity.error ?? remove.error ?? null,
    isAdding: add.isPending,
  };
}
