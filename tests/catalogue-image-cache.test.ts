import { expect, it, vi } from "vitest";
import sharp from "sharp";
vi.mock("server-only", () => ({}));
import { resizedCatalogueImage } from "@/lib/catalogue-image-cache";
it("creates small variants and reuses a bounded derivative rather than downloading again", async () => {
  const source = await sharp({
    create: { width: 1400, height: 1800, channels: 3, background: "navy" },
  })
    .webp()
    .toBuffer();
  const download = vi.fn(async () => new Blob([new Uint8Array(source)]));
  const small = await resizedCatalogueImage("test-variant", 96, download);
  expect((await sharp(small).metadata()).width).toBe(96);
  expect(small.byteLength).toBeLessThan(source.byteLength);
  expect(await resizedCatalogueImage("test-variant", 96, download)).toBe(small);
  expect(download).toHaveBeenCalledTimes(1);
});
it("shares a derivative in progress between concurrent requests", async () => {
  const source = await sharp({
    create: { width: 640, height: 800, channels: 3, background: "red" },
  })
    .webp()
    .toBuffer();
  const download = vi.fn(async () => new Blob([new Uint8Array(source)]));
  const results = await Promise.all(
    Array.from({ length: 6 }, () =>
      resizedCatalogueImage("concurrent-test", 192, download)
    )
  );
  expect(download).toHaveBeenCalledTimes(1);
  expect(results.every(bytes => bytes === results[0])).toBe(true);
});
