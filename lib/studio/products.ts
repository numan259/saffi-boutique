import { z } from "zod";

export const productEditorSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(160)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    price_usd: z
      .number()
      .positive()
      .max(99999999.99)
      .multipleOf(0.01)
      .nullable(),
    category: z.string().trim().min(1).max(80),
    fabric: z.string().trim().max(300),
    short_description: z.string().trim().max(500),
    description: z.string().trim().max(10000),
    available_sizes: z.array(z.string().trim().min(1).max(30)).max(20),
    custom_available: z.boolean(),
    customisable: z.array(z.string().trim().min(1).max(80)).max(20),
    production_min_days: z.number().int().min(1).max(365),
    production_max_days: z.number().int().min(1).max(365),
    details_confirmed: z.boolean(),
    collection_visible: z.boolean(),
  })
  .refine(p => p.production_max_days >= p.production_min_days, {
    message: "Maximum production time must be at least the minimum.",
    path: ["production_max_days"],
  });

export type ProductEditor = z.infer<typeof productEditorSchema>;
export type StudioProduct = ProductEditor & {
  id: string;
  published: boolean;
  updated_at: string;
  home_featured: boolean;
};
export type SaveState = { error?: string };
export function publishProblem(
  p: ProductEditor,
  imageCount: number
): string | null {
  if (!p.details_confirmed)
    return "Confirm the product details with the client before publishing.";
  if (!p.price_usd || !p.fabric || !p.description)
    return "Publishing requires a price, fabric and description.";
  if (imageCount < 1) return "Add at least one image before publishing.";
  return null;
}
export const draftDefaults: ProductEditor = {
  name: "",
  slug: "",
  price_usd: null,
  category: "dresses",
  fabric: "",
  short_description: "",
  description: "",
  available_sizes: [],
  custom_available: false,
  customisable: [],
  production_min_days: 14,
  production_max_days: 21,
  details_confirmed: false,
  collection_visible: true,
};
