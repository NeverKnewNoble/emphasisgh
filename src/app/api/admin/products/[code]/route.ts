import { db } from "@/db";
import type { NewProduct } from "@/types/db";
import { listCategories, setProductImages, setProductVariations, updateProduct } from "@/db/queries/catalog";
import { deleteProductsByCodes, findAdminProductByCode, listProductFileUrlsByCodes } from "@/db/queries/admin-catalog-routes";
import { assertProductSlugFree, checkVariationIds, listVariationSetsWithUsage, loadProductDetail, normaliseTiers, productPatch, resolveCategoryAndGroup, resolvePictures, resolveProductVideo, slugOrFromName } from "@/app/api/_lib/admin-catalog";
import { droppedPictures, releasePictures } from "@/app/api/_lib/pictures";
import { toCategoryOptions } from "@/utils/api/admin-catalog";
import { TAGS, invalidate } from "@/app/api/_lib/cache";
import { notFound } from "@/app/api/_lib/errors";
import { body, handle, noContent } from "@/app/api/_lib/http";

type Ctx = RouteContext<"/api/admin/products/[code]">;

/* GET → { product, categories, variations }: everything ProductEditor needs */
export const GET = handle<Ctx>("staff", async (_req, ctx) => {
  const { code } = await ctx.params;
  const [product, categories, variations] = await Promise.all([
    loadProductDetail(code),
    listCategories(),
    listVariationSetsWithUsage(),
  ]);
  return { product, categories: toCategoryOptions(categories), variations };
});

/* PATCH  Partial<ProductInput> → product */
export const PATCH = handle<Ctx>("staff", async (req, ctx) => {
  const { code } = await ctx.params;
  const patch = await body(req, productPatch);

  let dropped: (string | null | undefined)[] = [];
  const product = await db.transaction(async (tx) => {
    const current = await findAdminProductByCode(code, tx);
    if (!current) throw notFound("That product");
    const values: Partial<NewProduct> = { updatedAt: new Date() };

    /* category and group */
    const categoryChanged = patch.categorySlug !== undefined && patch.categorySlug !== current.category.slug;
    let categoryId = current.categoryId;
    if (patch.categorySlug !== undefined || patch.groupSlug !== undefined) {
      const groupRef =
        patch.groupSlug !== undefined ? patch.groupSlug : categoryChanged ? null : (current.group?.slug ?? null);
      const resolved = await resolveCategoryAndGroup(patch.categorySlug ?? current.category.slug, groupRef, tx);
      categoryId = resolved.category.id;
      values.categoryId = categoryId;
      values.groupId = resolved.groupId;
    }

    /* web address: re-checked when it or the category changes */
    let slug = current.slug;
    if (patch.slug !== undefined) slug = slugOrFromName(patch.slug, patch.name ?? current.name);
    if (slug !== current.slug || categoryId !== current.categoryId) {
      await assertProductSlugFree(categoryId, slug, current.id, tx);
      values.slug = slug;
    }

    if (patch.tiers !== undefined || patch.minQuantity !== undefined) {
      Object.assign(values, normaliseTiers(patch.tiers ?? current.tiers, patch.minQuantity));
    }

    if (patch.status !== undefined && patch.status !== current.status) {
      values.status = patch.status;
      values.publishedAt = patch.status === "published" ? new Date() : null;
    }

    if (patch.name !== undefined) values.name = patch.name;
    if (patch.description !== undefined) values.summary = patch.description;
    if (patch.price !== undefined) values.unitPrice = patch.price;
    if (patch.unitLabel !== undefined) values.unitLabel = patch.unitLabel;
    if (patch.art !== undefined) values.art = patch.art;
    if (patch.color !== undefined) values.color = patch.color;
    if (patch.badges !== undefined) values.badges = patch.badges;
    if (patch.highlights !== undefined) values.highlights = patch.highlights;
    if (patch.storyTitle !== undefined) values.storyTitle = patch.storyTitle;
    if (patch.story !== undefined) values.story = patch.story;
    if (patch.specs !== undefined) values.specs = patch.specs;
    if (patch.turnaround !== undefined) values.turnaround = patch.turnaround;
    if (patch.customSize !== undefined) values.customSize = patch.customSize;

    if (patch.variationIds !== undefined) {
      await checkVariationIds(patch.variationIds, tx);
      await setProductVariations(current.id, patch.variationIds, tx);
    }
    if (patch.photos !== undefined) {
      const keep = current.images.map((i) => i.url);
      const photos = await resolvePictures(patch.photos, "product_image", keep, "photos", tx);
      await setProductImages(current.id, photos, tx);
      dropped = droppedPictures(keep, photos.map((p) => p.url));
    }
    if (patch.video !== undefined) {
      values.videoUrl = await resolveProductVideo(patch.video, current.videoUrl, tx);
      dropped = [...dropped, ...droppedPictures([current.videoUrl], [values.videoUrl])];
    }

    await updateProduct(current.id, values, tx);
    return loadProductDetail(current.code, tx);
  });

  invalidate(TAGS.catalog);
  await releasePictures(dropped); // photos and video the admin removed or replaced
  return product;
});

/* DELETE → 204. Past orders keep their copy; carts and favourites are cleared by the foreign keys. */
export const DELETE = handle<Ctx>("staff", async (_req, ctx) => {
  const { code } = await ctx.params;
  const files = await listProductFileUrlsByCodes([code]); // before the delete: the rows cascade away
  const n = await deleteProductsByCodes([code]);
  if (!n) throw notFound("That product");
  invalidate(TAGS.catalog);
  await releasePictures(files);
  return noContent();
});
