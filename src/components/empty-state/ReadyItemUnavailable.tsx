import Link from "next/link";
import { primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { BoxArt } from "./illustrations";

/* A ready-made product page whose item has sold out or been taken down */
export default function ReadyItemUnavailable() {
  return (
    <div className="mx-auto max-w-360 px-5 py-16 lg:px-10">
      <EmptyState
        art={<BoxArt />}
        title="This product isn’t available"
        body="It may have sold out or been taken down."
        actions={
          <Link href="/ready-made" className={primaryButton}>
            See all ready-made products
          </Link>
        }
      />
    </div>
  );
}
