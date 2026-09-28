// Public address used in WhatsApp messages, Stripe return links, auth emails and
// SEO. NEXT_PUBLIC_SITE_URL wins, except that a localhost value is ignored on
// Vercel, where the project's production domain (set by Vercel) is used instead.
// Env names are written out in full so Next.js can inline them in the browser.
export function resolveSiteUrl(
  configured: string | null | undefined = process.env.NEXT_PUBLIC_SITE_URL,
  vercelDomain: string | null | undefined = process.env
    .NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL
) {
  const local = !configured || /\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(configured);
  if (configured && !(local && vercelDomain))
    return configured.replace(/\/+$/, "");
  if (vercelDomain) return `https://${vercelDomain.replace(/^https?:\/\//, "")}`;
  return "http://localhost:3000";
}

export const site = {
  name: "Saffi Boutique",
  description: "Handmade Afghan clothing, made to order in Pakistan.",
  url: resolveSiteUrl(),
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923259926807",
  productionTime: "2–3 weeks",
  deliveryRegion: "European countries and the USA",
  tagline: "Dress to impress",
};
export const categoryLabels: Record<string, string> = {
  all: "All pieces",
  formal: "Formalwear",
  dresses: "Dresses",
  sets: "Sets",
  outerwear: "Outerwear",
};
export const money = (value: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
export function whatsappLink(message?: string): string | null {
  if (!/^[1-9]\d{7,14}$/.test(site.whatsapp)) return null;
  return `https://wa.me/${site.whatsapp}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
