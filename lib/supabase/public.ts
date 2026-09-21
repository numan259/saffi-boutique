import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnvironment } from "@/lib/env";
// Never forward Studio cookies or use a secret key for public catalogue reads.
export function publicCatalogueClient() {
  const { url, key } = supabaseEnvironment();
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store" }),
    },
  });
}
