import type { Metadata } from "next";
import { Suspense } from "react";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import AuthFormSkeleton from "@/components/skeleton/account/AuthFormSkeleton";

export const metadata: Metadata = { title: "Choose a new password | EMFARSIS" };

/* the form reads ?token= from the emailed link, so it renders inside Suspense */
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<AuthFormSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
