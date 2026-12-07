import Link from "next/link";
import type { SignedOutProps } from "@/types/emptyState";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "./EmptyState";
import { KeyArt } from "./illustrations";

/* Shown on account pages when nobody is signed in */
export default function SignedOut({ what, reason }: SignedOutProps) {
  return (
    <EmptyState
      tone="cyan"
      art={<KeyArt />}
      title={`Sign in to see ${what}`}
      body={reason}
      actions={
        <>
          <Link href="/auth/login" className={primaryButton}>
            Sign in
          </Link>
          <Link href="/auth/sign-up" className={ghostButton}>
            Create an account
          </Link>
        </>
      }
    />
  );
}
