import { expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  result: {
    data: [] as Record<string, unknown>[],
    error: null as object | null,
  },
  eq: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("react", () => ({ cache: (fn: unknown) => fn }));
vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/supabase/public", () => ({
  publicCatalogueClient: () => ({
    from: () => ({
      select: () => ({
        eq: (...args: unknown[]) => {
          mocks.eq(...args);
          return { order: () => ({ order: async () => mocks.result }) };
        },
      }),
    }),
  }),
}));
import { getProducts } from "@/lib/repositories/products";
it("requests published records and preserves numeric photo ordering", async () => {
  mocks.result = {
    data: [
      {
        slug: "dress",
        price_usd: 180,
        fabric: "",
        customisable: [],
        product_images: [
          { id: "second", sort_order: 1 },
          { id: "cover", sort_order: 0 },
        ],
      },
    ],
    error: null,
  };
  const products = await getProducts();
  expect(mocks.eq).toHaveBeenCalledWith("published", true);
  expect(products[0].images).toEqual([
    "/api/catalogue-images/cover",
    "/api/catalogue-images/second",
  ]);
});
it("does not resurrect preview dresses on empty results or database errors", async () => {
  mocks.result = { data: [], error: null };
  expect(await getProducts()).toEqual([]);
  mocks.result = { data: [], error: {} };
  await expect(getProducts()).rejects.toThrow(/temporarily unavailable/);
});
