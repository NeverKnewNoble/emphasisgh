import type { Metadata } from "next";
import DesignsView from "@/components/account/DesignsView";
import { CONTACT, SAMPLE_ACCOUNT } from "@/utils/sampleData";

export const metadata: Metadata = { title: "Saved designs | EMFARSIS" };

export default function DesignsPage() {
  return <DesignsView account={SAMPLE_ACCOUNT} whatsapp={CONTACT.whatsapp} />;
}
