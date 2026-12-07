import Link from "next/link";
import { ghostButton, primaryButton } from "@/utils/ui";
import EmptyState from "../EmptyState";
import { KeyArt } from "../illustrations";

/* Shown on admin pages when no staff member is signed in */
export default function AdminSignedOut() {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-16">
      <EmptyState
        art={<KeyArt />}
        title="Staff sign-in required"
        body="The admin area is for EMFARSIS staff. Sign in with your staff account to manage orders and products."
        actions={
          <>
            <Link href="/admin/login" className={primaryButton}>
              Staff sign-in
            </Link>
            <Link href="/" className={ghostButton}>
              Back to the shop
            </Link>
          </>
        }
      />
    </div>
  );
}
