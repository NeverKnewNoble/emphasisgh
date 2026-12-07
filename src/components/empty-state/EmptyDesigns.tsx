import Link from "next/link";
import type { EmptyHelpProps } from "@/types/emptyState";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { CanvasArt } from "./illustrations";

export default function EmptyDesigns({ whatsapp }: EmptyHelpProps) {
  return (
    <EmptyState
      tone="paper"
      art={<CanvasArt />}
      title="No saved designs yet"
      body="Designs we make for you, and artwork you send us, are kept here so you can reprint them without starting over."
      actions={
        <>
          <Link href="/shop" className={primaryButton}>
            Choose a product
          </Link>
          <a
            href={`https://wa.me/${whatsapp}?text=${encodeURIComponent("Hello EMFARSIS, I'd like to send you my artwork.")}`}
            target="_blank"
            rel="noopener noreferrer"
            className={ghostButton}
          >
            Send us your artwork
          </a>
        </>
      }
    />
  );
}
