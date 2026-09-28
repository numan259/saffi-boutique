import type { Product } from "@/lib/types";
import type { OrderDraft } from "./validation";
import { measurementFields } from "./measurements";
import { money, site } from "@/lib/site";
import { priceNote, shippingCountries, type CountryCode } from "@/lib/commerce";

export const countryName = (code: string) =>
  shippingCountries[code as CountryCode] || code;

export function orderSummary(
  product: Product,
  draft: OrderDraft,
  reference?: string,
  paidOnline = false
) {
  const fit =
    draft.fit === "standard"
      ? `Standard size: ${draft.size}`
      : `Custom measurements (${draft.unit}):\n${measurementFields.map(field => `${field.label}: ${draft.measurements[field.key]} ${draft.unit}`).join("\n")}`;
  return [
    paidOnline ? "Saffi Boutique order" : "Saffi Boutique order enquiry",
    ...(reference ? [`Reference: ${reference}`] : []),
    `Piece: ${product.name}`,
    `Price: ${money(product.price_usd)} (${priceNote.toLowerCase()})`,
    paidOnline
      ? "Payment: full price, paid online by secure card checkout"
      : "Payment: to be arranged with Saffi Boutique",
    `Production: ${site.productionTime}, plus delivery`,
    "",
    fit,
    "",
    "Customisation:",
    ...product.customisable.map(
      key => `${key}: ${draft.customisations[key] || "No preference"}`
    ),
    "",
    `Name: ${draft.name}`,
    `Email: ${draft.email}`,
    `WhatsApp: ${draft.whatsapp}`,
    `Delivery country: ${countryName(draft.country)}`,
    "",
    `Notes: ${draft.notes || "None"}`,
  ].join("\n");
}
