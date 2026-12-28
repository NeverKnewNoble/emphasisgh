import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";
import { googleEnabled } from "@/app/api/_lib/google";

export const metadata: Metadata = { title: "Create an account | EMFARSIS" };

export default function SignUpPage() {
  return <AuthForm mode="sign-up" googleEnabled={googleEnabled} />;
}
