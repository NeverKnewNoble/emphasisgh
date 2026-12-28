import type { Metadata } from "next";
import localFont from "next/font/local";
import QueryProvider from "@/components/providers/QueryProvider";
import Toaster from "@/components/providers/Toaster";
import "./globals.css";

/* EMFARSIS brand font, supplied by the client. Used for body text and headings. */
const sharpSans = localFont({
  variable: "--font-sharp-sans",
  src: [
    { path: "./fonts/sharp-sans-regular.otf", weight: "400", style: "normal" },
    { path: "./fonts/sharp-sans-medium.otf", weight: "500", style: "normal" },
    { path: "./fonts/sharp-sans-bold.otf", weight: "700", style: "normal" },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  title: "EMFARSIS",
  description:
    "Business cards, flyers, banners, apparel and branding, designed and printed by EMFARSIS.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sharpSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <QueryProvider>
          {children}
          <Toaster />
        </QueryProvider>
      </body>
    </html>
  );
}
