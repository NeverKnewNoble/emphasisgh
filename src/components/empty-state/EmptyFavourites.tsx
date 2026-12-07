import Link from "next/link";
import type { EmptyFavouritesProps } from "@/types/emptyState";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { BoardArt } from "./illustrations";

export default function EmptyFavourites({ signedIn }: EmptyFavouritesProps) {
  return (
    <EmptyState
      tone="orange"
      art={<BoardArt />}
      title="No favourites yet"
      body="Tap the heart on any product to save it here, so you can compare options or come back when you're ready to order."
      actions={
        <>
          <Link href="/shop" className={primaryButton}>
            Browse all products
          </Link>
          {!signedIn && (
            <Link href="/auth/login" className={ghostButton}>
              Sign in
            </Link>
          )}
        </>
      }
    />
  );
}
