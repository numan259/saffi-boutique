// Regenerates web brand assets from the original logo (public/brand/Logo.jpg).
// Usage: node scripts/prepare-brand.mjs   (crop boxes assume the current 1300x1298 logo)
import sharp from "sharp";
const src = "public/brand/Logo.jpg";
const emblem = { left: 285, top: 140, width: 730, height: 790 };
await sharp(src).extract(emblem).resize({ height: 200 }).webp({ quality: 90 }).toFile("public/brand/emblem.webp");
await sharp(src).extract({ left: 200, top: 130, width: 900, height: 1000 }).resize({ width: 520 }).webp({ quality: 88 }).toFile("public/brand/logo.webp");
const square = await sharp(src).extract({ left: 260, top: 140, width: 790, height: 790 }).png().toBuffer();
await sharp(square).resize(256, 256).png().toFile("app/icon.png");
await sharp(square).resize(180, 180).png().toFile("app/apple-icon.png");
const logo = await sharp(src).extract({ left: 150, top: 120, width: 1000, height: 1000 }).resize({ height: 560 }).png().toBuffer();
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#000000" } })
  .composite([{ input: logo, gravity: "center" }]).jpeg({ quality: 85 }).toFile("app/opengraph-image.jpg");
console.log("done");
