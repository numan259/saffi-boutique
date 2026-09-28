import { z } from "zod";
import type { Product } from "@/lib/types";
import { measurementFields, toCm } from "./measurements";
import { isShippingCountry } from "@/lib/commerce";

export const draftSchema = z
  .object({
    fit: z.enum(["standard", "custom"]),
    unit: z.enum(["cm", "in"]),
    size: z.string().max(20),
    measurements: z.record(z.string().max(40), z.string().max(20)),
    customisations: z.record(z.string().max(60), z.string().trim().max(200)),
    name: z.string().trim().min(1, "Add your name.").max(100),
    email: z.email("Enter a valid email address.").max(254),
    whatsapp: z
      .string()
      .trim()
      .regex(/^\+[1-9][\d ()-]{6,24}$/, "Include + and your country code.")
      .refine(value => {
        const digits = value.replace(/\D/g, "");
        return digits.length >= 8 && digits.length <= 15;
      }, "Use a valid international phone number."),
    // ISO country code from the supported delivery list.
    country: z
      .string()
      .trim()
      .refine(isShippingCountry, "Choose a delivery country from the list."),
    notes: z.string().trim().max(2000, "Keep notes under 2,000 characters."),
  })
  .strict();
export type OrderDraft = z.infer<typeof draftSchema>;
export type FormErrors = Record<string, string>;

export function emptyDraft(product: Product): OrderDraft {
  return {
    fit: product.available_sizes.length ? "standard" : "custom",
    unit: "cm",
    size: "",
    measurements: {},
    customisations: {},
    name: "",
    email: "",
    whatsapp: "",
    country: "",
    notes: "",
  };
}

export function validateFit(draft: OrderDraft, product: Product): FormErrors {
  const errors: FormErrors = {};
  if (!["cm", "in"].includes(draft.unit)) errors.unit = "Choose cm or inches.";
  if (draft.fit === "standard") {
    if (!product.available_sizes.includes(draft.size))
      errors.size = "Choose one of the available sizes.";
  } else if (draft.fit === "custom") {
    if (!product.custom_available)
      errors.fit = "Custom sizing is not available for this piece.";
    for (const field of measurementFields) {
      const raw = draft.measurements[field.key] || "";
      const cm = toCm(Number(raw), draft.unit);
      // Small tolerance accounts for rounding at unit conversion boundaries.
      if (
        !raw.trim() ||
        !Number.isFinite(cm) ||
        cm < field.min - 0.02 ||
        cm > field.max + 0.02
      ) {
        errors[field.key] =
          `Check your ${field.label.toLowerCase()} measurement (${draft.unit}).`;
      }
    }
    for (const key of Object.keys(draft.measurements)) {
      if (!measurementFields.some(field => field.key === key))
        errors.measurements = "Remove unsupported measurements.";
    }
  } else errors.fit = "Choose a fit option.";
  return errors;
}

export function validateOrder(
  input: unknown,
  product: Product
): { draft?: OrderDraft; errors: FormErrors } {
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success)
    return {
      errors: Object.fromEntries(
        parsed.error.issues.map(issue => [
          String(issue.path[0] || "form"),
          issue.message,
        ])
      ),
    };
  const draft = parsed.data;
  const errors = validateFit(draft, product);
  for (const key of Object.keys(draft.customisations)) {
    if (!product.customisable.includes(key))
      errors.customisations = "This piece does not support that customisation.";
  }
  return { draft: Object.keys(errors).length ? undefined : draft, errors };
}
