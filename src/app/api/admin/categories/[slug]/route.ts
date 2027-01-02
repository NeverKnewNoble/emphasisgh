import { z } from "zod";
import { db } from "@/db";
import type { NewCategory } from "@/types/db";
import { deleteCategory, findCategoryBySlug, updateCategory } from "@/db/queries/catalog";
import {
  clashingProductSlugs,
  countProductsInCategory,
  findCategoryWithGroups,
  moveCategoryProducts,
  productCountByGroup,
} from "@/db/queries/admin-catalog-routes";
import {
  assertCategoryFree,
  categoryPatch,
  loadAdminCategory,
  resolveCategoryImage,
  slugOrFromName,
  syncGroups,
} from "@/app/api/_lib/admin-catalog";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { conflict, notFound, unprocessable } from "@/app/api/_lib/errors";
import { body, handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/categories/[slug]">;

/* GET → AdminCategory */
export const GET = handle<Ctx>("staff", async (_req, ctx) => {
  const { slug } = await ctx.params;
  return loadAdminCategory(slug);
});

/* PATCH  Partial<CategoryInput> → AdminCategory. Sections sent replace the list (see syncGroups). */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const { slug } = await ctx.params;
  const patch = await body(req, categoryPatch);

  let dropped: (string | null | undefined)[] = [];
  const category = await db.transaction(async (tx) => {
    const current = await findCategoryWithGroups(slug, tx);
    if (!current) throw notFound("That category");
    const values: Partial<NewCategory> = { updatedAt: new Date() };

    const name = patch.name ?? current.name;
    const nextSlug = patch.slug !== undefined ? slugOrFromName(patch.slug, name) : current.slug;
    if (name !== current.name || nextSlug !== current.slug) {
      await assertCategoryFree(name, nextSlug, current.id, tx);
      values.name = name;
      values.slug = nextSlug;
    }
    if (patch.title !== undefined) values.title = patch.title || name;
    else if (name !== current.name && current.title === current.name) values.title = name;
    if (patch.intro !== undefined) values.intro = patch.intro;
    if (patch.art !== undefined) values.art = patch.art;
    if (patch.color !== undefined) values.color = patch.color;
    if (patch.tone !== undefined) values.tone = patch.tone;
    if (patch.visible !== undefined) values.visible = patch.visible;
    if (patch.imagePosition !== undefined) values.imagePosition = patch.imagePosition;
    if (patch.bannerColor !== undefined) values.bannerColor = patch.bannerColor;
    if (patch.highlights !== undefined) values.highlights = patch.highlights;
    const image = await resolveCategoryImage(patch.image, current.image, tx);
    if (image !== undefined) {
      values.image = image;
      dropped = droppedPictures([current.image], [image]);
    }
    const bannerImage = await resolveCategoryImage(patch.bannerImage, current.bannerImage, tx, "bannerImage");
    if (bannerImage !== undefined) {
      values.bannerImage = bannerImage;
      dropped = [...dropped, ...droppedPictures([current.bannerImage], [bannerImage])];
    }

    await updateCategory(current.id, values, tx);
    if (patch.groups !== undefined) {
      await syncGroups(current.id, patch.groups, current.groups, await productCountByGroup(current.id, tx), tx);
    }
    return loadAdminCategory(nextSlug, tx);
  });

  invalidate(TAGS.catalog);
  await releasePictures(dropped); // the pictures it replaced or removed
  return category;
});

const removeInput = z.object({ moveProductsTo: z.string().trim().min(1).optional() });

/* DELETE  { moveProductsTo? } → 204; 409 while it still has products and no target category */
export const DELETE = handle<Ctx>("staff", async (req, ctx) => {
  const { slug } = await ctx.params;
  const { moveProductsTo } = await body(req, removeInput);

  const pictures = await db.transaction(async (tx) => {
    const current = await findCategoryBySlug(slug, tx);
    if (!current) throw notFound("That category");
    const n = await countProductsInCategory(current.id, tx);
    if (n) {
      if (!moveProductsTo)
        throw conflict(`${current.name} still has ${n} product${n === 1 ? "" : "s"}. Move or delete them first.`, {
          moveProductsTo: "Choose a category to move the products to",
        });
      const target = await findCategoryBySlug(moveProductsTo, tx);
      if (!target || target.id === current.id)
        throw unprocessable("Choose another category to move the products to.", { moveProductsTo: "Choose another category" });
      const clashes = await clashingProductSlugs(current.id, target.id, tx);
      if (clashes.length)
        throw conflict(`${target.name} already has products at these web addresses: ${clashes.join(", ")}.`, {
          moveProductsTo: "Some web addresses are already used there",
        });
      await moveCategoryProducts(current.id, target.id, tx);
    }
    await deleteCategory(current.id, tx);
    return [current.image, current.bannerImage];
  });

  invalidate(TAGS.catalog);
  await releasePictures(pictures);
  return noContent();
});
