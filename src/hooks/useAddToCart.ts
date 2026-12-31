"use client";

import { useRouter } from "next/navigation";
import { useCartActions } from "@/hooks/useCartActions";
import { isApiError } from "@/services";
import type { CartLine } from "@/types/cart";
import { lineSummary } from "@/utils/cartToast";
import { notify } from "@/utils/toast";

/*
  "Add to cart" on a product or ready-made page, with its toast: "Added to cart" and a
  "View cart" button, or the reason it failed (with "Try again" when it's worth it).
  Resolves true when the line went in. Works the same for the device cart and the server cart.
  `replace` is a line this one takes the place of (the cart's "Change sizes"): it is removed once the new one is in.
*/
export function useAddToCart() {
  const router = useRouter();
  const cart = useCartActions();

  const add = async (line: CartLine, replace?: string): Promise<boolean> => {
    try {
      /* same sizes as the line being changed: take it out first, or adding would merge the two */
      if (replace && replace === line.id) await cart.remove(replace);
      await cart.add(line);
      const replaced = !!replace && replace !== line.id && (await cart.remove(replace).then(() => true, () => false));
      notify.success(replace ? "Cart updated" : "Added to cart", {
        description: lineSummary(line),
        action: { label: "View cart", onClick: () => router.push("/account/cart") },
      });
      return true;
    } catch (err) {
      notify.error(err, {
        title: "Couldn’t add to cart",
        retry: isApiError(err) && err.retryable ? () => void add(line, replace) : undefined,
      });
      return false;
    }
  };

  return { add, isAdding: cart.isAdding };
}
