import { afterEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("@/lib/site", () => ({ site: { url: "https://saffi.example" } }));
vi.mock("@/lib/repositories/products", () => ({
  getProducts: async () => [{ slug: "approved-dress" }],
}));
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
afterEach(() => vi.unstubAllEnvs());
it("keeps previews out of search indexes", async () => {
  vi.stubEnv("INDEXING_ENABLED", "false");
  expect(await sitemap()).toEqual([]);
  expect(robots().rules).toEqual({ userAgent: "*", disallow: "/" });
});
it("lists public pages and published products only when indexing is enabled", async () => {
  vi.stubEnv("INDEXING_ENABLED", "true");
  const urls = (await sitemap()).map(entry => entry.url);
  expect(urls).toHaveLength(8);
  expect(urls).toContain("https://saffi.example/shipping-returns");
  expect(urls).toContain("https://saffi.example/product/approved-dress");
  expect(urls.some(url => /studio|order|auth|checkout/.test(url))).toBe(false);
  expect(robots().sitemap).toBe("https://saffi.example/sitemap.xml");
});

it("never sends customers to localhost from a Vercel deployment", async () => {
  const { resolveSiteUrl } =
    await vi.importActual<typeof import("@/lib/site")>("@/lib/site");
  expect(resolveSiteUrl("https://saffi.example/", null)).toBe("https://saffi.example");
  expect(resolveSiteUrl("http://localhost:3000", "saffi-boutique.vercel.app")).toBe(
    "https://saffi-boutique.vercel.app"
  );
  expect(resolveSiteUrl(null, "saffi-boutique.vercel.app")).toBe(
    "https://saffi-boutique.vercel.app"
  );
  expect(resolveSiteUrl("https://saffi.example", "saffi-boutique.vercel.app")).toBe(
    "https://saffi.example"
  );
  expect(resolveSiteUrl(null, null)).toBe("http://localhost:3000");
});
