import type { Product } from "@/lib/types";
import type { OrderDraft } from "./validation";
import { measurementFields } from "./measurements";
import { money, site, paymentSplit } from "@/lib/site";

export function orderSummary(
  product: Product,
  draft: OrderDraft,
  reference?: string
) {
  const fit =
    draft.fit === "standard"
      ? `Standard size: ${draft.size}`
      : `Custom measurements (${draft.unit}):\n${measurementFields.map(field => `${field.label}: ${draft.measurements[field.key]} ${draft.unit}`).join("\n")}`;
  return [
    "Saffi Boutique order enquiry",
    ...(reference ? [`Reference: ${reference}`] : []),
    `Piece: ${product.name}`,
    `Dress price: ${money(product.price_usd)}`,
    `50% deposit: ${money(paymentSplit(product.price_usd).deposit)}`,
    `50% remaining balance: ${money(paymentSplit(product.price_usd).balance)}`,
    `Production: ${site.productionTime}, plus delivery`,
    `Delivery: ${site.deliveryRegion}. Shipping costs to confirm.`,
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
    `Country: ${draft.country}`,
    "",
    `Notes: ${draft.notes || "None"}`,
    "Please confirm payment methods, when the remaining balance is due, shipping costs and next steps.",
  ].join("\n");
}
