export const site = {
  name: "Saffi Boutique",
  description: "Handmade Afghan clothing, made to order in Pakistan.",
  url: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || "923259926807",
  productionTime: "2–3 weeks",
  deliveryRegion: "European countries and the USA",
  depositPercent: 50,
};
export function paymentSplit(price: number) {
  const totalCents = Math.round(price * 100);
  const depositCents = Math.round((totalCents * site.depositPercent) / 100);
  return {
    deposit: depositCents / 100,
    balance: (totalCents - depositCents) / 100,
  };
}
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
