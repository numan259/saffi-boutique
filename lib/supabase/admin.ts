import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseEnvironment } from "@/lib/env";
export function orderServiceClient() {
  const { url } = supabaseEnvironment();
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("Order service is not configured.");
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
