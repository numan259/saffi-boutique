import { expect, it } from "vitest";
import {
  draftDefaults,
  productEditorSchema,
  publishProblem,
} from "@/lib/studio/products";

const draft = { ...draftDefaults, name: "Dress", slug: "dress" };
const confirmed = {
  ...draft,
  price_usd: 150,
  fabric: "Cotton",
  description: "Confirmed description",
  available_sizes: ["M"],
  details_confirmed: true,
};
it("permits incomplete drafts without invented commercial details", () => {
  expect(productEditorSchema.safeParse(draft).success).toBe(true);
  expect(publishProblem(draft, 5)).toMatch(/Confirm/);
});
it("rejects invalid slugs, price precision and production ranges", () => {
  for (const changes of [
    { slug: "../dress" },
    { price_usd: 0 },
    { price_usd: 1.005 },
    { production_min_days: 30, production_max_days: 14 },
  ])
    expect(
      productEditorSchema.safeParse({ ...draft, ...changes }).success
    ).toBe(false);
});
it("requires display details and a photo, while allowing enquiry-only sizing", () => {
  expect(publishProblem(confirmed, 0)).toMatch(/image/);
  expect(publishProblem({ ...confirmed, fabric: "" }, 1)).toMatch(/fabric/);
  expect(publishProblem({ ...confirmed, available_sizes: [] }, 1)).toBeNull();
  expect(publishProblem(confirmed, 1)).toBeNull();
});
