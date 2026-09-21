"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { studioAdminId } from "@/lib/env";
import { requireStudioAdmin } from "@/lib/studio/auth";
import { site } from "@/lib/site";

export async function signIn(form: FormData) {
  const email = z.email().max(254).safeParse(form.get("email"));
  const password = z.string().min(1).max(256).safeParse(form.get("password"));
  if (!email.success || !password.success)
    redirect("/studio/login?message=invalid");
  const client = await createClient();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.data,
    password: password.data,
  });
  if (error || !data.user) redirect("/studio/login?message=invalid");
  if (data.user.id !== studioAdminId() || !data.user.email_confirmed_at) {
    await client.auth.signOut({ scope: "local" });
    redirect("/studio/login?message=denied");
  }
  redirect("/studio");
}

export async function signOut() {
  const client = await createClient();
  const { error } = await client.auth.signOut({ scope: "local" });
  if (error) redirect("/studio/login?message=signout");
  redirect("/studio/login");
}

export async function requestPassword(form: FormData) {
  const email = z.email().max(254).safeParse(form.get("email"));
  if (!email.success) redirect("/studio/login?message=invalid");
  const client = await createClient();
  const { error } = await client.auth.resetPasswordForEmail(email.data, {
    redirectTo: new URL("/auth/callback", site.url).toString(),
  });
  if (error) redirect("/studio/login?message=retry");
  redirect("/studio/login?message=sent");
}

export async function updatePassword(form: FormData) {
  const { client } = await requireStudioAdmin();
  const password = z.string().min(12).max(128).safeParse(form.get("password"));
  if (!password.success || password.data !== form.get("confirm"))
    redirect("/studio/password?message=invalid");
  const { error } = await client.auth.updateUser({ password: password.data });
  if (error) redirect("/studio/password?message=retry");
  redirect("/studio?message=password-saved");
}
