/* Shapes used by the seed script (src/db/seed.ts) and its pure mapping (src/db/seed-data.ts) */
import type {
  categories, categoryGroups, orderEvents, orderItems, orders, payments, products, readyItemSizes, readyItems,
  variationChoices, variationSets,
} from "@/db/schema";

/* what an insert into table T takes */
export type Insert<T extends { $inferInsert: unknown }> = T["$inferInsert"];

export interface CategorySeed {
  row: Insert<typeof categories>;
  /* category_id is filled in by seed.ts */
  groups: Omit<Insert<typeof categoryGroups>, "categoryId">[];
}

export interface VariationSetSeed {
  signature: string;
  row: Insert<typeof variationSets>;
  choices: Omit<Insert<typeof variationChoices>, "setId">[];
}

export interface ProductSeed {
  categorySlug: string;
  /* the group the item appears in first, as getProduct picks it */
  groupSlug: string;
  /* option signatures, in display order, to link the variation sets */
  signatures: string[];
  /* category_id and group_id are filled in by seed.ts */
  row: Omit<Insert<typeof products>, "categoryId" | "groupId">;
}

export interface ReadyItemSeed {
  row: Insert<typeof readyItems>;
  sizes: Omit<Insert<typeof readyItemSizes>, "itemId">[];
}

export interface OrderSeed {
  row: Insert<typeof orders>;
  /* order_id and product_id are filled in by seed.ts */
  items: Omit<Insert<typeof orderItems>, "orderId">[];
  events: Omit<Insert<typeof orderEvents>, "orderId">[];
  payment?: Omit<Insert<typeof payments>, "orderId">;
}

/* generated ids seed.ts collects as it inserts */
export type Ids = {
  categoryBySlug: Map<string, string>;
  /* key: "categorySlug/groupSlug" */
  groupByPath: Map<string, string>;
};
