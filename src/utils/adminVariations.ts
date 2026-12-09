import type { VariationSet } from "@/types/admin";
import { createLocalStore } from "./localStore";

/* Variations added or edited in the admin, saved in this browser so the product
   editor sees them too. null until staff change something: pages then use the
   sample list from the server.
   TODO: replace with the database once variations are saved there. */
const store = createLocalStore<VariationSet[] | null>("emfarsis-admin-variations", null);

export const subscribeAdminVariations = store.subscribe;
export const getAdminVariationsSnapshot = store.get;
export const getAdminVariationsServerSnapshot = store.getServer;
export const saveAdminVariations = store.set;
