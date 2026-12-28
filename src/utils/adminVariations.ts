import type { VariationSet } from "@/types/admin";
import type { VariationInput } from "@/types/services";
import { createLocalStore } from "./localStore";

/* @deprecated: variations used to be saved in this browser. The Variations page and product editor
   now read and save through /api/admin/variations; this store stays only while hooks/useAdmin.ts
   still exports useAdminVariations. */
const store = createLocalStore<VariationSet[] | null>("emfarsis-admin-variations", null);

export const subscribeAdminVariations = store.subscribe;
export const getAdminVariationsSnapshot = store.get;
export const getAdminVariationsServerSnapshot = store.getServer;
export const saveAdminVariations = store.set;

/* a variation card's set as the body of POST /api/admin/variations or PATCH …/[id]
   (the server keys choices by `id`, and makes keys from labels when empty) */
export const toVariationInput = (v: VariationSet): VariationInput => ({
  name: v.name,
  display: v.display,
  required: !!v.required,
  choices: v.choices.map((c) => ({
    id: c.id,
    label: c.label,
    detail: c.detail ?? null,
    hex: c.hex ?? null,
    ...(c.priceDelta !== undefined && { priceDelta: c.priceDelta }),
    ...(c.priceFactor !== undefined && { priceFactor: c.priceFactor }),
    recommended: !!c.recommended,
    size: c.size ?? null,
  })),
});
