import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { studioAdminId } from "@/lib/env";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let target = "/studio/login?message=expired";
  if (code) {
    const client = await createClient();
    const { data, error } = await client.auth.exchangeCodeForSession(code);
    if (
      !error &&
      data.user?.id === studioAdminId() &&
      data.user.email_confirmed_at
    ) {
      target = "/studio/password";
    } else if (!error) {
      await client.auth.signOut({ scope: "local" });
      target = "/studio/login?message=denied";
    }
  }
  const response = NextResponse.redirect(new URL(target, request.url));
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}
