import type { FavouriteItem } from "@/types/favourites";
import type { DeviceCartLine } from "@/types/queries";
import type { CartLineInput } from "@/types/services";

/* A device cart line as the line POST /api/cart/merge (and /quote) expects.
   Ready-made lines are "itemId:sizeId" (or "itemId:one-size"), plus ":colourId" when a colour was picked,
   and link to /ready-made/….
   Product lines send the chosen options when the line kept them; older lines without
   `selection` send none, and the server fills optional choices and reports any it can't. */
export function deviceLineInput(line: DeviceCartLine): CartLineInput {
  const ready = line.kind ? line.kind === "ready" : line.href.startsWith("/ready-made/");
  if (ready) {
    const [, idSize, idColor] = line.id.split(":");
    const size = line.sizeId ?? idSize;
    const color = line.colorId ?? idColor;
    return {
      kind: "ready",
      readyItemId: line.productId,
      ...(size && size !== "one-size" ? { sizeId: size } : {}),
      ...(color ? { colorId: color } : {}),
      quantity: line.quantity,
    };
  }
  return {
    kind: "product",
    productId: line.productId,
    selection: line.selection ?? {},
    quantity: line.quantity,
    ...(line.fileIds?.length ? { fileIds: line.fileIds } : {}),
  };
}

export const deviceCartInputs = (lines: DeviceCartLine[] | null | undefined): CartLineInput[] => (lines ?? []).map(deviceLineInput);

/* favourite ids for POST /api/account/favourites/merge ("category/item", a product id or code) */
export const deviceFavouriteIds = (items: FavouriteItem[] | null | undefined) => (items ?? []).map((i) => i.id);
