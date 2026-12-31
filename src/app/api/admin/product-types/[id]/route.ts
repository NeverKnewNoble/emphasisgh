import { db } from "@/db";
import type { NewProductType } from "@/types/db";
import { findCategoryById } from "@/db/queries/catalog";
import { countProductsInType, deleteType, findTypeById, setTypeProductsGroup, updateType } from "@/db/queries/product-types";
import {
  assertTypeSlugFree,
  loadAdminType,
  productTypePatch,
  resolveTypeGroup,
  resolveTypePicture,
  slugOrFromName,
} from "@/app/api/_lib/admin-catalog";
import { isUuid } from "@/app/api/_lib/content";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { conflict, notFound } from "@/app/api/_lib/errors";
import { body, handle, noContent } from "@/app/api/_lib/http";

/* RouteContext<"/api/admin/product-types/[id]"> once next typegen has seen this route */
type Ctx = { params: Promise<{ id: string }> };

const load = async (id: string) => {
  const type = isUuid(id) ? await findTypeById(id) : undefined;
  if (!type) throw notFound("That menu item");
  return type;
};

/* GET → AdminProductType */
export const GET = handle<Ctx>("staff", async (_req, ctx) => loadAdminType((await load((await ctx.params).id)).id));

/* PATCH  Partial<ProductTypeInput> (no category) → AdminProductType. A new section moves its products with it. */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const current = await load((await ctx.params).id);
  const patch = await body(req, productTypePatch);

  let dropped: (string | null | undefined)[] = [];
  const type = await db.transaction(async (tx) => {
    const category = (await findCategoryById(current.categoryId, tx))!;
    const values: Partial<NewProductType> = { updatedAt: new Date() };
    if (patch.name !== undefined) values.name = patch.name;
    if (patch.intro !== undefined) values.intro = patch.intro;
    if (patch.slug !== undefined) {
      const slug = slugOrFromName(patch.slug, patch.name ?? current.name);
      if (slug !== current.slug) {
        await assertTypeSlugFree(current.categoryId, slug, current.id, tx);
        values.slug = slug;
      }
    }
    if (patch.groupSlug !== undefined) {
      const groupId = await resolveTypeGroup(current.categoryId, category.name, patch.groupSlug, tx);
      if (groupId !== current.groupId) {
        values.groupId = groupId;
        await setTypeProductsGroup(current.id, groupId, tx);
      }
    }
    const picture = await resolveTypePicture(patch.picture, current.picture, tx);
    if (picture !== undefined) {
      values.picture = picture;
      dropped = droppedPictures([current.picture], [picture]);
    }
    await updateType(current.id, values, tx);
    return loadAdminType(current.id, tx);
  });

  invalidate(TAGS.catalog);
  await releasePictures(dropped); // the picture it replaced or removed
  return type;
});

/* DELETE → 204; 409 while products are still in it (move them to another menu item first) */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const current = await load((await ctx.params).id);
  await db.transaction(async (tx) => {
    const n = await countProductsInType(current.id, tx);
    if (n)
      throw conflict(`${current.name} still has ${n} product${n === 1 ? "" : "s"}. Move ${n === 1 ? "it" : "them"} to another menu item first.`, {
        productCount: String(n),
      });
    await deleteType(current.id, tx);
  });
  invalidate(TAGS.catalog);
  await releasePictures([current.picture]);
  return noContent();
});
