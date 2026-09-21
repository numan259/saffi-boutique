import { describe, it, expect } from "vitest";
import fs from "node:fs";
import products from "@/data/products.preview.json";
describe("dress photo mapping", () => {
  it("features dress1 and puts the remaining fourteen in the collection", () => {
    expect(
      products.filter(p => p.home_featured).map(p => p.source_folder)
    ).toEqual(["dress1"]);
    expect(products.filter(p => p.collection_visible)).toHaveLength(14);
  });
  it("has all 70 photos, covers first, in numeric order and available on disk", () => {
    expect(products.flatMap(p => p.images)).toHaveLength(70);
    for (const p of products) {
      expect(p.images[0]).toBe(`/images/dresses/${p.source_folder}-0.webp`);
      const positions = p.images.map(src =>
        Number(src.match(/-(\d+)\.webp$/)![1])
      );
      expect(positions).toEqual([...positions].sort((a, b) => a - b));
      for (const image of p.images)
        expect(fs.existsSync(`assets/preview${image}`)).toBe(true);
    }
  });
});
