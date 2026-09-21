import { expect, it } from "vitest";
import sharp from "sharp";
import { preparePhoto } from "@/lib/studio/photo-processing";

it("converts uploads to bounded WebP images", async () => {
  const source = await sharp({
    create: { width: 2200, height: 2800, channels: 3, background: "red" },
  })
    .jpeg()
    .toBuffer();
  const result = await preparePhoto(source);
  expect(result.width).toBeLessThanOrEqual(1400);
  expect(result.height).toBeLessThanOrEqual(1800);
  expect((await sharp(result.bytes).metadata()).format).toBe("webp");
});
it("rejects non-images and vector files", async () => {
  await expect(preparePhoto(Buffer.from("not an image"))).rejects.toThrow();
  await expect(
    preparePhoto(
      Buffer.from(
        '<svg width="10" height="10"><rect width="10" height="10"/></svg>'
      )
    )
  ).rejects.toThrow();
});
