"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStudioAdmin } from "@/lib/studio/auth";
export async function setOrderStatus(form: FormData) {
  const { client } = await requireStudioAdmin();
  const parsed = z
    .object({
      id: z.uuid(),
      status: z.enum(["new", "in_production", "shipped"]),
      updated_at: z.string().min(1).max(80),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) redirect("/studio/orders");
  const { id, status, updated_at } = parsed.data;
  const result = await client
    .from("orders")
    .update({ status })
    .eq("id", id)
    .eq("updated_at", updated_at)
    .select("id")
    .maybeSingle();
  revalidatePath("/studio/orders");
  revalidatePath(`/studio/orders/${id}`);
  redirect(
    `/studio/orders/${id}?message=${result.error || !result.data ? "retry" : "saved"}`
  );
}
