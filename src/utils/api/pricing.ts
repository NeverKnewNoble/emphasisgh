import type { PromoCodeRow } from "@/types/db";
import type { LineSnapshot, ProductWithRelations, PromoResult } from "@/types/api/pricing";
import type { OptionGroup, Product, QuantityTier } from "@/types/product";
import { formatCedi } from "@/utils/format";

/* Pure money and row-mapping helpers for server-side pricing (app/api/_lib/pricing.ts) */

export const round2 = (n: number) => Math.round(n * 100) / 100;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isUuid = (s: string) => UUID.test(s);

export const subtotalOf = (lines: { snapshot: LineSnapshot }[]) => round2(lines.reduce((s, l) => s + l.snapshot.lineTotal, 0));

/* ---------- product row -> Product (the shape utils/pricing.ts works on) ---------- */

export function sortedTiers(tiers: QuantityTier[]): QuantityTier[] {
  const list = [...(tiers ?? [])].filter((t) => t.qty > 0).sort((a, b) => a.qty - b.qty);
  return list.length ? list : [{ qty: 1, discount: 0 }];
}

export function toPricingProduct(row: ProductWithRelations): Product {
  const options: OptionGroup[] = row.variations
    .map((v) => v.set)
    .filter((set) => set.choices.length > 0)
    .map((set) => ({
      id: set.key,
      label: set.name,
      display: set.display,
      required: set.required,
      choices: set.choices.map((c) => ({
        id: c.key,
        label: c.label,
        detail: c.detail ?? undefined,
        hex: c.hex ?? undefined,
        priceDelta: c.priceDelta,
        priceFactor: c.priceFactor,
        recommended: c.recommended,
        size: c.sizeW != null && c.sizeH != null ? { w: c.sizeW, h: c.sizeH } : undefined,
      })),
    }));
  return {
    id: row.id,
    slug: row.slug,
    categorySlug: row.category.slug,
    categoryName: row.category.name,
    groupName: row.group?.name ?? "",
    name: row.name,
    art: row.art,
    color: row.color ?? undefined,
    summary: row.summary,
    badges: row.badges,
    unitPrice: row.unitPrice,
    unitLabel: row.unitLabel,
    tiers: sortedTiers(row.tiers),
    options,
    highlights: row.highlights,
    storyTitle: row.storyTitle,
    story: row.story,
    specs: row.specs,
    turnaround: row.turnaround,
    customSize: row.customSize ?? undefined,
  };
}

/* ---------- promo codes ---------- */

/* What a valid code takes off this subtotal, or why it can't be used. Pass a row locked with
   lockPromoCode inside the checkout transaction so the last use can't be taken twice. */
export function evaluatePromo(promo: PromoCodeRow | undefined, subtotal: number, now = new Date()): PromoResult {
  if (!promo) return { ok: false, reason: "We don't recognise that code." };
  if (!promo.active) return { ok: false, reason: "That code is no longer active." };
  if (promo.startsAt && promo.startsAt > now) return { ok: false, reason: "That code can't be used yet." };
  if (promo.endsAt && promo.endsAt <= now) return { ok: false, reason: "That code has expired." };
  if (promo.maxUses != null && promo.usedCount >= promo.maxUses)
    return { ok: false, reason: "That code has been used up." };
  if (subtotal < promo.minSubtotal)
    return { ok: false, reason: `That code needs an order of at least ${formatCedi(promo.minSubtotal)}.` };

  const discount =
    promo.type === "percent"
      ? round2((subtotal * Math.min(Math.max(promo.value, 0), 100)) / 100)
      : round2(Math.min(Math.max(promo.value, 0), subtotal));
  const amount = promo.type === "percent" ? `${promo.value}% off` : `${formatCedi(promo.value)} off`;
  return { ok: true, promo, discount, label: promo.description.trim() || amount };
}
