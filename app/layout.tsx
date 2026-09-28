import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DM_Sans, Michroma, Poppins } from "next/font/google";
import { SiteHeader } from "@/components/layout/site-header";
import { Footer } from "@/components/layout/footer";
import { site } from "@/lib/site";
import { indexingEnabled } from "@/lib/seo";
import { brandAssets } from "@/lib/brand";
import "./globals.css";
const bodyFont = DM_Sans({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});
const displayFont = Poppins({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
  display: "swap",
});
const taglineFont = Michroma({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-tagline",
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: `${site.name} — Handmade Afghan clothing`,
    template: `%s | ${site.name}`,
  },
  description: site.description,
  robots: { index: indexingEnabled(), follow: indexingEnabled() },
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: site.name,
    title: site.name,
    description: site.description,
    url: "/",
  },
  twitter: { card: "summary", title: site.name, description: site.description },
};
export const viewport: Viewport = {
  themeColor: "#0b0a0d",
  colorScheme: "dark",
};
export default function RootLayout({ children }: { children: ReactNode }) {
  const brand = brandAssets();
  return (
    <html lang="en">
      <body
        className={`${bodyFont.variable} ${displayFont.variable} ${taglineFont.variable}`}
      >
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        {/* Disappears automatically when INDEXING_ENABLED=true at launch. */}
        {!indexingEnabled() && (
          <div className="preview-banner" role="note">
            Preview site — prices and details are still being confirmed.
          </div>
        )}
        <SiteHeader emblemSrc={brand.emblem} />
        <main id="main-content">{children}</main>
        <Footer logoSrc={brand.logo} />
      </body>
    </html>
  );
}
