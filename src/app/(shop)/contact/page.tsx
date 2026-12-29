import type { Metadata } from "next";
import ContactForm from "@/components/contact/ContactForm";
import { ContactDetails, FindUs } from "@/components/contact/ContactInfo";
import HeaderPhoto from "@/components/ui/HeaderPhoto";
import { HEADER_PHOTOS } from "@/utils/sampleData";

export const metadata: Metadata = {
  title: "Contact us | EMFARSIS",
  description: "Call, WhatsApp, email or visit the EMFARSIS studio in Accra for printing, branding and design.",
};

export default function ContactPage() {
  return (
    <div className="bg-white">
      {/* Header band */}
      <div className="relative isolate overflow-hidden bg-ink text-white">
        <HeaderPhoto photo={HEADER_PHOTOS.contact} />
        <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-20">
          <p className="text-[15px] font-semibold text-cyan">Contact</p>
          <h1 className="mt-3 max-w-[18ch] font-display text-[clamp(1.87rem,4.25vw,3.06rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
            Let’s talk about your print
          </h1>
          <p className="mt-5 max-w-[52ch] text-[17px] leading-relaxed text-white/75">
            Quotes, design help, bulk orders or a question about delivery. Send a message, call, or come and see us in Accra.
          </p>
        </div>
      </div>

      {/* Form and details side by side at the same height, then the map across the page */}
      <div className="mx-auto grid max-w-360 gap-8 px-5 pt-14 pb-12 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12 lg:px-10 lg:pt-20 lg:pb-14">
        <div className="reveal">
          <ContactForm />
        </div>
        <ContactDetails />
      </div>

      <FindUs />
    </div>
  );
}
