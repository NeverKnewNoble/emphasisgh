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
*/
export function useAddToCart() {
  const router = useRouter();
  const cart = useCartActions();

  const add = async (line: CartLine): Promise<boolean> => {
    try {
      await cart.add(line);
      notify.success("Added to cart", {
        description: lineSummary(line),
        action: { label: "View cart", onClick: () => router.push("/account/cart") },
      });
      return true;
    } catch (err) {
      notify.error(err, {
        title: "Couldn’t add to cart",
        retry: isApiError(err) && err.retryable ? () => void add(line) : undefined,
      });
      return false;
    }
  };

  return { add, isAdding: cart.isAdding };
}
