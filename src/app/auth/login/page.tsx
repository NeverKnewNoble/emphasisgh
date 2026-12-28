import type { Metadata } from "next";
import AuthForm from "@/components/auth/AuthForm";
import { googleEnabled } from "@/app/api/_lib/google";

export const metadata: Metadata = { title: "Sign in | EMFARSIS" };

export default function LoginPage() {
  return <AuthForm mode="login" googleEnabled={googleEnabled} />;
}
