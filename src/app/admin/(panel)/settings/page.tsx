import type { Metadata } from "next";
import ContactSettingsEditor from "@/components/admin/ContactSettingsEditor";

export const metadata: Metadata = { title: "Contact & social" };

export default function Page() {
  return <ContactSettingsEditor />;
}
