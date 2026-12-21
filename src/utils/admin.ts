import type { AdminCategory, AdminCategoryOption, AdminProduct, VariationSet } from "@/types/admin";
import type { OptionGroup } from "@/types/product";
import { allProductParams, getProduct } from "./product";
import { ADMIN_DRAFT_IDS, ADMIN_ORDERS, CATEGORIES } from "./sampleData";

/* Server-side builders that shape the storefront catalogue into admin records.
   TODO: read these from the database once the admin saves real data. */

const signature = (g: OptionGroup) => `${g.label}|${g.display}|${g.required ? "required" : ""}|${g.choices.map((c) => c.label).join(",")}`;

function buildVariations() {
  const sets = new Map<string, VariationSet>();
  const idsBySignature = new Map<string, string>();
  const usedIds = new Set<string>();

  for (const { category, item } of allProductParams()) {
    const product = getProduct(category, item);
    if (!product) continue;
    for (const g of product.options) {
      const sig = signature(g);
      let id = idsBySignature.get(sig);
      if (!id) {
        id = g.id;
        for (let n = 2; usedIds.has(id); n++) id = `${g.id}-${n}`;
        usedIds.add(id);
        idsBySignature.set(sig, id);
        sets.set(id, { id, name: g.label, display: g.display, required: g.required, choices: g.choices, productCount: 0, categories: [] });
      }
      const set = sets.get(id)!;
      set.productCount++;
      if (!set.categories.includes(product.categoryName)) set.categories.push(product.categoryName);
    }
  }
  return { sets: [...sets.values()], idsBySignature };
}

let cache: { products: AdminProduct[]; variations: VariationSet[] } | undefined;

function build() {
  if (cache) return cache;
  const { sets, idsBySignature } = buildVariations();
  const products = allProductParams().flatMap(({ category, item }, i) => {
    const p = getProduct(category, item);
    if (!p) return [];
    const product: AdminProduct = {
      id: p.id,
      name: p.name,
      slug: p.slug,
      categorySlug: p.categorySlug,
      categoryName: p.categoryName,
      groupName: p.groupName,
      art: p.art,
      color: p.color,
      description: p.summary,
      price: p.unitPrice,
      unitLabel: p.unitLabel,
      tiers: p.tiers,
      variationIds: p.options.map((g) => idsBySignature.get(signature(g))!),
      status: ADMIN_DRAFT_IDS.includes(p.id) ? "draft" : "published",
      // sample "last edited" dates spread over the past few weeks
      updated: `2026-${i % 3 === 0 ? "11" : "12"}-${String(((i * 7) % 5) + 1).padStart(2, "0")}`,
    };
    return [product];
  });
  cache = { products, variations: sets };
  return cache;
}

export const adminProducts = () => build().products;
export const getAdminProduct = (id: string) => build().products.find((p) => p.id === id);
export const variationSets = () => build().variations;

export const adminCategories = (): AdminCategory[] =>
  CATEGORIES.map((c) => ({
    slug: c.slug,
    name: c.name,
    intro: c.intro,
    art: c.highlights[0].art,
    color: c.highlights[0].color,
    tone: c.highlights[0].tone,
    visible: true,
    groups: c.groups.map((g) => ({
      slug: g.slug,
      name: g.name,
      productCount: build().products.filter((p) => p.categorySlug === c.slug && p.groupName === g.name).length,
    })),
  }));

export const categoryOptions = (): AdminCategoryOption[] =>
  CATEGORIES.map((c) => ({ slug: c.slug, name: c.name, groups: c.groups.map((g) => g.name) }));

export const adminOrders = () => ADMIN_ORDERS;
export const getAdminOrder = (id: string) => ADMIN_ORDERS.find((o) => o.id === id);
