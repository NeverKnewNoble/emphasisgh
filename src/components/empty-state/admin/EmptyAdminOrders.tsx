import Link from "next/link";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { BoxArt } from "../illustrations";

export default function EmptyAdminOrders() {
  return (
    <EmptyState
      size="compact"
      as="h2"
      art={<BoxArt />}
      title="No orders yet"
      body="When a customer checks out, their order shows up here with the products, options, payment and delivery details."
      actions={
        <>
          <Link href="/admin/products" className={primaryButton}>
            Check your products
          </Link>
          <Link href="/" target="_blank" className={ghostButton}>
            View the shop
          </Link>
        </>
      }
    />
  );
}
