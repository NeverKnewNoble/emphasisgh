import type { Metadata } from "next";
import ContactForm from "@/components/contact/ContactForm";
import { ContactDetails, FindUs } from "@/components/contact/ContactInfo";

export const metadata: Metadata = {
  title: "Contact us | EMFARSIS",
  description: "Call, WhatsApp, email or visit the EMFARSIS studio in Accra for printing, branding and design.",
};

export default function ContactPage() {
  return (
    <div className="bg-white">
      {/* Header band */}
      <div className="bg-ink text-white">
        <div className="mx-auto max-w-360 px-5 py-14 lg:px-10 lg:py-20">
          <p className="text-[16px] font-semibold text-cyan">Contact</p>
          <h1 className="mt-3 max-w-[18ch] font-display text-[clamp(2.2rem,5vw,3.6rem)] font-bold leading-[1.02] tracking-[-0.025em] text-balance">
            Let’s talk about your print
          </h1>
          <p className="mt-5 max-w-[52ch] text-[18px] leading-relaxed text-white/75">
            Quotes, design help, bulk orders or a question about delivery. Send a message, call, or come and see us in Accra.
          </p>
        </div>
      </div>

      <div className="mx-auto grid max-w-360 gap-8 px-5 py-14 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-12 lg:px-10 lg:py-20">
        <div className="reveal">
          <ContactForm />
        </div>

        <div className="flex flex-col gap-6">
          <ContactDetails />
          <FindUs />
        </div>
      </div>
    </div>
  );
}
