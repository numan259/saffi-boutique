import sharp from "sharp";

export async function preparePhoto(bytes: Buffer) {
  const source = sharp(bytes, {
    limitInputPixels: 40000000,
    failOn: "warning",
  });
  const metadata = await source.metadata();
  if (
    !metadata.format ||
    !["jpeg", "png", "webp"].includes(metadata.format) ||
    (metadata.pages || 1) > 1
  )
    throw new Error("Use a still JPEG, PNG or WebP photo.");
  const { data, info } = await source
    .rotate()
    .resize({
      width: 1400,
      height: 1800,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  if (data.length > 5242880)
    throw new Error("This photo is too large after processing.");
  return { bytes: data, width: info.width, height: info.height };
}
