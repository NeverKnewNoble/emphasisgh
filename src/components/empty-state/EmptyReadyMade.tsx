import Link from "next/link";
import { primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { BoxArt } from "./illustrations";

/* The ready-made page when no product is on sale */
export default function EmptyReadyMade() {
  return (
    <EmptyState
      as="h2"
      art={<BoxArt />}
      title="Nothing here yet"
      body="New products are on the way. In the meantime, we can print your own design."
      actions={
        <Link href="/shop" className={primaryButton}>
          Shop all products
        </Link>
      }
    />
  );
}
