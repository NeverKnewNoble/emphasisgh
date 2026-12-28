import { z } from "zod";
import { db } from "@/db";
import type { NewVariationSet } from "@/types/db";
import {
  deleteVariationSet,
  findVariationSet,
  productsUsingSet,
  replaceChoices,
  updateVariationSet,
  variationUsage,
} from "@/db/queries/variations";
import { siblingSetKeys } from "@/db/queries/admin-catalog-routes";
import { prepareChoices, slugOrFromName, variationPatch } from "@/app/api/_lib/admin-catalog";
import { storedChoicesAsInput, toVariationSet } from "@/utils/api/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { conflict, notFound, unprocessable } from "@/app/api/_lib/errors";
import { body, handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/variations/[id]">;

/* the id from the URL, or 404 (a malformed uuid would otherwise be a database error) */
async function setId(ctx: Ctx) {
  const { id } = await ctx.params;
  if (!z.uuid().safeParse(id).success) throw notFound("That variation");
  return id;
}

/* GET → VariationSet + the products using it */
export const GET = handle<Ctx>("staff", async (_req, ctx) => {
  const id = await setId(ctx);
  const [set, usage, products] = await Promise.all([findVariationSet(id), variationUsage(), productsUsingSet(id)]);
  if (!set) throw notFound("That variation");
  return {
    ...toVariationSet(set, usage.find((u) => u.setId === id)),
    products: products.map((p) => ({ code: p.code, name: p.name })),
  };
});

/* PATCH  Partial<VariationInput> → VariationSet. Choices sent replace the old ones. */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const id = await setId(ctx);
  const patch = await body(req, variationPatch);

  const set = await db.transaction(async (tx) => {
    const current = await findVariationSet(id, tx);
    if (!current) throw notFound("That variation");
    const values: Partial<NewVariationSet> = { updatedAt: new Date() };

    if (patch.name !== undefined) values.name = patch.name;
    if (patch.required !== undefined) values.required = patch.required;
    if (patch.display !== undefined) values.display = patch.display;
    if (patch.key !== undefined) {
      const key = slugOrFromName(patch.key, patch.name ?? current.name, "key");
      if (key !== current.key) {
        const clash = (await siblingSetKeys(id, tx)).some((r) => r.key === key);
        if (clash)
          throw unprocessable("A product using this variation already has another one with that key.", { key: "Already used on a product" });
        values.key = key;
      }
    }

    const display = patch.display ?? current.display;
    if (patch.choices !== undefined) {
      await replaceChoices(id, prepareChoices(display, patch.choices), tx);
    } else if (display !== current.display) {
      prepareChoices(display, storedChoicesAsInput(current.choices)); // the stored choices must suit the new display
    }

    await updateVariationSet(id, values, tx);
    return (await findVariationSet(id, tx))!;
  });

  invalidate(TAGS.catalog);
  const usage = (await variationUsage()).find((u) => u.setId === id);
  return toVariationSet(set, usage);
});

/* DELETE → 204; 409 with the product list while any product uses it */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const id = await setId(ctx);
  await db.transaction(async (tx) => {
    const current = await findVariationSet(id, tx);
    if (!current) throw notFound("That variation");
    const using = await productsUsingSet(id, tx);
    if (using.length) {
      const names = using.map((p) => `${p.name} (${p.code})`);
      throw conflict(
        `${current.name} is used by ${using.length} product${using.length === 1 ? "" : "s"}: ${names.join(", ")}. Remove it from them first.`,
        { products: using.map((p) => p.code).join(",") },
      );
    }
    await deleteVariationSet(id, tx);
  });
  invalidate(TAGS.catalog);
  return noContent();
});
