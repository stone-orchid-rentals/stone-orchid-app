import type { Metadata } from "next";
import { Geist, Geist_Mono, Cormorant_Garamond, DM_Sans } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Brand fonts, matching stoneorchidrentals.com (Cormorant Garamond headings,
// DM Sans body). Only used on client-facing pages — see ClientBrandShell.
const brandHeading = Cormorant_Garamond({
  variable: "--font-brand-heading",
  weight: ["500", "600", "700"],
  subsets: ["latin"],
});

const brandBody = DM_Sans({
  variable: "--font-brand-body",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Stone Orchid Rentals",
  description: "Internal booking & inventory tool",
};

// Every page here reads live booking/inventory data on every request; there's
// no meaningful static shell to ship instantly, so opt the whole app out of
// instant-navigation prerendering rather than add Suspense boundaries everywhere.
export const instant = false;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${brandHeading.variable} ${brandBody.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
