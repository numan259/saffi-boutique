export type BrandAssets = { emblem: string | null; logo: string | null };

// Generated from public/brand/Logo.jpg by scripts/prepare-brand.mjs.
// Fixed paths rather than a disk check: on Vercel, public/ files are served by
// the CDN and are not on the server function's filesystem.
export function brandAssets(): BrandAssets {
  return { emblem: "/brand/emblem.webp", logo: "/brand/logo.webp" };
}
