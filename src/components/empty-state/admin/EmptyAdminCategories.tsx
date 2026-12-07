import type { AdminEmptyProps } from "@/types/emptyState";
import { primaryButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { FoldersArt } from "../illustrations";

export default function EmptyAdminCategories({ onAdd }: AdminEmptyProps) {
  return (
    <EmptyState
      size="compact"
      as="h2"
      art={<FoldersArt />}
      title="No categories yet"
      body="Categories are the sections of your shop, like Business cards or Clothing & bags. Add one, then put products in it."
      actions={
        onAdd && (
          <button type="button" onClick={onAdd} className={primaryButton}>
            Add a category
          </button>
        )
      }
    />
  );
}
