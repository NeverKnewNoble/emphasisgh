import Link from "next/link";
import { primaryButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { CanvasArt } from "../illustrations";

/* Admin Home page with no banners: the top of the shop shows "Banners coming soon" until one is added */
export default function EmptyAdminBanners() {
  return (
    <EmptyState
      size="compact"
      as="h2"
      tone="orange"
      art={<CanvasArt />}
      title="Add a banner to the home page"
      body="There are no banners yet, so the top of the home page says “Banners coming soon”. Upload a banner picture (1920 × 500 pixels for computers, 1080 × 1080 for phones) to show it there."
      actions={
        <Link href="/admin/home-page/new" className={primaryButton}>
          Add a banner
        </Link>
      }
    />
  );
}
