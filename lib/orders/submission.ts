import { z } from "zod";
import { draftSchema } from "./validation";
export const submissionSchema = z
  .object({
    productSlug: z
      .string()
      .max(160)
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    quotedPrice: z.number().positive(),
    idempotencyKey: z.uuid(),
    draft: draftSchema,
    // Required when online payment is enabled; checked by the route.
    acceptedTerms: z.boolean().optional(),
  })
  .strict();
export function stableJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stableJson).join(",")}]`;
  if (value && typeof value === "object")
    return `{${Object.entries(value)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${JSON.stringify(k)}:${stableJson(v)}`)
      .join(",")}}`;
  return JSON.stringify(value);
}
