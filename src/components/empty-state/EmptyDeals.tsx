import Link from "next/link";
import { primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { TagArt } from "./illustrations";

/* The deals page when no deal is switched on */
export default function EmptyDeals() {
  return (
    <EmptyState
      as="h2"
      tone="orange"
      art={<TagArt />}
      title="No promotions right now"
      body="Check back soon, or browse everything we print."
      actions={
        <Link href="/shop" className={primaryButton}>
          Shop all products
        </Link>
      }
    />
  );
}
