import "server-only";
import { orderServiceClient } from "@/lib/supabase/admin";

export type CustomerOrderView = {
  reference: string;
  public_token: string;
  payment_status: string;
  status: string;
  total_cents: number | null;
  currency: string;
  product_snapshot: { product?: { name?: string } };
};
// Only non-personal fields: these pages are reachable by anyone holding the link.
const fields =
  "reference,public_token,payment_status,status,total_cents,currency,product_snapshot";

export async function orderByToken(token: string) {
  const result = await orderServiceClient()
    .from("orders")
    .select(fields)
    .eq("public_token", token)
    .maybeSingle();
  if (result.error) throw new Error("Unable to load this order. Please retry.");
  return result.data as CustomerOrderView | null;
}

export async function orderBySession(sessionId: string) {
  const db = orderServiceClient();
  const payment = await db
    .from("order_payments")
    .select("order_id,status")
    .eq("stripe_session_id", sessionId)
    .maybeSingle();
  if (payment.error) throw new Error("Unable to load this payment. Please retry.");
  if (!payment.data) return null;
  const order = await db
    .from("orders")
    .select(fields)
    .eq("id", payment.data.order_id)
    .single();
  if (order.error) throw new Error("Unable to load this order. Please retry.");
  return {
    order: order.data as CustomerOrderView,
    paymentStatus: payment.data.status as string,
  };
}
