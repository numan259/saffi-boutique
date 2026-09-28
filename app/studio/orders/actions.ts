"use server";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireStudioAdmin } from "@/lib/studio/auth";
import {
  reconcileOrderPayments,
  reconcileStalePayments,
} from "@/lib/payments/reconcile";
import { logFailure } from "@/lib/safe-log";
import { fulfilmentStatuses } from "@/lib/studio/order-labels";

export async function setOrderStatus(form: FormData) {
  const { client } = await requireStudioAdmin();
  const parsed = z
    .object({
      id: z.uuid(),
      status: z.enum(fulfilmentStatuses),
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
  const message = result.error
    ? /Payment must be received/.test(result.error.message)
      ? "unpaid"
      : "retry"
    : result.data
      ? "saved"
      : "retry";
  redirect(`/studio/orders/${id}?message=${message}`);
}

// Asks Stripe for the latest state of this order's payments.
export async function checkOrderWithStripe(form: FormData) {
  await requireStudioAdmin();
  const id = z.uuid().safeParse(form.get("id"));
  if (!id.success) redirect("/studio/orders");
  let message = "checked";
  try {
    const result = await reconcileOrderPayments(id.data);
    if (result.error) message = "payments-off";
    else if (result.changed) message = "updated";
  } catch {
    logFailure("stripe_reconcile_failed");
    message = "stripe-failed";
  }
  revalidatePath(`/studio/orders/${id.data}`);
  redirect(`/studio/orders/${id.data}?message=${message}`);
}

export async function checkStaleWithStripe() {
  await requireStudioAdmin();
  let message = "checked";
  try {
    const result = await reconcileStalePayments();
    if (result.changed) message = "updated";
  } catch {
    logFailure("stripe_reconcile_failed");
    message = "stripe-failed";
  }
  revalidatePath("/studio/orders");
  redirect(`/studio/orders?message=${message}`);
}

// Marks a payment alert as handled after it was sorted out in Stripe.
export async function resolvePaymentAlert(form: FormData) {
  const { client } = await requireStudioAdmin();
  const eventId = z.string().min(1).max(255).safeParse(form.get("event_id"));
  const orderId = z.uuid().safeParse(form.get("order_id"));
  if (!eventId.success) redirect("/studio/orders");
  await client
    .from("payment_events")
    .update({ resolved_at: new Date().toISOString() })
    .eq("stripe_event_id", eventId.data)
    .is("resolved_at", null);
  revalidatePath("/studio");
  if (orderId.success) {
    revalidatePath(`/studio/orders/${orderId.data}`);
    redirect(`/studio/orders/${orderId.data}`);
  }
  redirect("/studio");
}
