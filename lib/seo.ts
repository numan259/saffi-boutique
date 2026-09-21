import "server-only";
import { site } from "@/lib/site";
export function indexingEnabled() {
  const url = new URL(site.url);
  return (
    process.env.INDEXING_ENABLED === "true" &&
    url.protocol === "https:" &&
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  );
}
