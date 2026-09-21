import "server-only";
import { z } from "zod";
export function isPublishableKey(value: string) {
  if (value.startsWith("sb_publishable_")) return true;
  try {
    return (
      JSON.parse(Buffer.from(value.split(".")[1], "base64url").toString())
        .role === "anon"
    );
  } catch {
    return false;
  }
}
const publicSchema = z.object({
  url: z.url(),
  key: z
    .string()
    .min(1)
    .refine(isPublishableKey, "Use a publishable key, never a secret key."),
});
export function supabaseEnvironment() {
  const result = publicSchema.safeParse({
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    key: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  });
  if (!result.success)
    throw new Error(
      "Supabase environment is missing or invalid. See .env.example."
    );
  return result.data;
}
export function studioAdminId() {
  return z.uuid().parse(process.env.STUDIO_ADMIN_USER_ID);
}
