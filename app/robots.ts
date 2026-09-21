import type { MetadataRoute } from "next";
import { indexingEnabled } from "@/lib/seo";
import { site } from "@/lib/site";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  if (!indexingEnabled()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/studio", "/auth", "/order/", "/api/orders"],
    },
    sitemap: new URL("/sitemap.xml", site.url).toString(),
  };
}
