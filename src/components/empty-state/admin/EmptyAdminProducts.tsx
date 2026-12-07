import Link from "next/link";
import { primaryButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { TagArt } from "../illustrations";

export default function EmptyAdminProducts() {
  return (
    <EmptyState
      size="compact"
      as="h2"
      tone="orange"
      art={<TagArt />}
      title="No products yet"
      body="Add your first product with its photos, price and options. Keep it as a draft until it's ready for customers."
      actions={
        <Link href="/admin/products/new" className={primaryButton}>
          Add a product
        </Link>
      }
    />
  );
}
