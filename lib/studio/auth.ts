import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { studioAdminId } from "@/lib/env";

// Call in every protected page and mutation, not just a layout.
export async function requireStudioAdmin() {
  const client = await createClient();
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) redirect("/studio/login");
  if (data.user.id !== studioAdminId() || !data.user.email_confirmed_at)
    redirect("/studio/login?message=denied");
  return { client, user: data.user };
}
