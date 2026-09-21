import "server-only";
import sharp from "sharp";
// Access is rechecked with RLS BEFORE this bounded per-process derivative cache.
const limit = 32 * 1024 * 1024;
const cache = new Map<string, { bytes: Uint8Array; until: number }>();
let used = 0;
const inFlight = new Map<string, Promise<Uint8Array>>();
let active = 0;
const waiting: Array<() => void> = [];
async function acquire() {
  if (active < 4) {
    active++;
    return;
  }
  if (waiting.length >= 100) throw new Error("Image service busy");
  await new Promise<void>(resolve => waiting.push(resolve));
}
function release() {
  const next = waiting.shift();
  if (next) next();
  else active--;
}

export async function resizedCatalogueImage(
  path: string,
  width: number,
  source: () => Promise<Blob>
) {
  const key = `${path}:${width}`;
  const previous = cache.get(key);
  if (previous && previous.until > Date.now()) {
    cache.delete(key);
    cache.set(key, previous);
    return previous.bytes;
  }
  if (previous) {
    used -= previous.bytes.byteLength;
    cache.delete(key);
  }
  if (inFlight.has(key)) return inFlight.get(key)!;
  const task = (async () => {
    await acquire();
    try {
      const image = await source();
      const bytes = new Uint8Array(
        await sharp(Buffer.from(await image.arrayBuffer()), {
          limitInputPixels: 40000000,
        })
          .resize({ width, withoutEnlargement: true })
          .webp({ quality: 78 })
          .toBuffer()
      );
      for (const [old, entry] of cache) {
        if (used + bytes.byteLength <= limit) break;
        used -= entry.bytes.byteLength;
        cache.delete(old);
      }
      if (bytes.byteLength <= limit) {
        cache.set(key, { bytes, until: Date.now() + 300000 });
        used += bytes.byteLength;
      }
      return bytes;
    } finally {
      release();
    }
  })();
  inFlight.set(key, task);
  try {
    return await task;
  } finally {
    inFlight.delete(key);
  }
}
